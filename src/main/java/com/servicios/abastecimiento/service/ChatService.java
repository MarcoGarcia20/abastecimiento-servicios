package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.entity.ChatMensaje;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.ForbiddenException;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.realtime.RealtimeEventService;
import com.servicios.abastecimiento.repository.ChatMensajeRepository;
import com.servicios.abastecimiento.security.SecuritySanitizer;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ChatService {

    private static final Set<String> TIPOS_MENSAJE = Set.of("TEXT", "IMAGE", "FILE", "AUDIO", "LOCATION");
    private static final int MAX_MEDIA_CHARS = 2_200_000;

    private final ChatMensajeRepository chatMensajeRepository;
    private final RealtimeEventService realtimeEventService;
    private final JdbcTemplate jdbcTemplate;

    public ChatService(
            ChatMensajeRepository chatMensajeRepository,
            RealtimeEventService realtimeEventService,
            JdbcTemplate jdbcTemplate) {
        this.chatMensajeRepository = chatMensajeRepository;
        this.realtimeEventService = realtimeEventService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> obtenerHistorial(String canalSolicitado, String solicitanteDni) {
        String canal = SecuritySanitizer.validarCanalChat(canalSolicitado);
        if (!SecuritySanitizer.usuarioPerteneceACanal(canal, solicitanteDni)) {
            throw new ForbiddenException("No tiene permiso para acceder a esta conversación privada.");
        }

        String cleanDni = solicitanteDni == null ? "" : solicitanteDni.trim();
        List<ChatMensaje> recientes = chatMensajeRepository
                .findTop80ByCanalOrderByFechaEnvioDesc(canal)
                .stream()
                .filter(m -> !estaOcultoPara(m, cleanDni))
                .collect(Collectors.toCollection(ArrayList::new));
        Collections.reverse(recientes);

        List<Map<String, Object>> usuariosEnLinea = realtimeEventService.listarUsuariosConectados();

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("canal", canal);
        resp.put("esPrivado", SecuritySanitizer.esCanalPrivado(canal));
        resp.put("onlineCount", usuariosEnLinea.size());
        resp.put("usuariosEnLinea", usuariosEnLinea);
        resp.put("mensajes", recientes);
        return resp;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listarContactos(String miDni) {
        String cleanMiDni = miDni == null ? "" : miDni.trim();
        Set<String> onlineDnis = new HashSet<>();
        for (Map<String, Object> u : realtimeEventService.listarUsuariosConectados()) {
            Object d = u.get("dni");
            if (d != null) {
                onlineDnis.add(d.toString().trim());
            }
        }

        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT TRIM(t.dni) AS dni,
                       TRIM(COALESCE(p.nombre,'') || ' ' || COALESCE(p.ap_paterno,'') || ' ' || COALESCE(p.ap_materno,'')) AS nombre_completo,
                       TRIM(t.cod_cargo) AS cod_cargo,
                       c.nombre AS nombre_cargo,
                       u.correo AS correo
                FROM usuario_sistema u
                JOIN trabajador t ON TRIM(t.dni) = TRIM(u.dni)
                JOIN persona p ON p.codigo_persona = t.codigo_persona
                JOIN cargo c ON c.cod_cargo = t.cod_cargo
                WHERE u.activo IS TRUE
                  AND TRIM(t.dni) <> TRIM(?)
                ORDER BY CASE TRIM(t.cod_cargo)
                    WHEN 'ADMIN' THEN 1
                    WHEN 'JEFE' THEN 2
                    WHEN 'CONTADOR' THEN 3
                    WHEN 'OPERADOR' THEN 4
                    ELSE 5
                END, nombre_completo
                """,
                cleanMiDni
        );

        List<Map<String, Object>> ultimosRows = jdbcTemplate.queryForList(
                """
                SELECT DISTINCT ON (canal)
                       canal, contenido, tipo_mensaje, archivo_nombre, eliminado_todos, fecha_envio, remitente_dni
                FROM chat_mensajes
                WHERE canal LIKE 'dm:%'
                  AND (canal LIKE ? OR canal LIKE ?)
                  AND POSITION(? IN COALESCE(oculto_para_dnis, '')) = 0
                ORDER BY canal, fecha_envio DESC
                """,
                "dm:" + cleanMiDni + ":%",
                "dm:%:" + cleanMiDni,
                cleanMiDni
        );
        Map<String, Map<String, Object>> ultimosPorCanal = new HashMap<>();
        for (Map<String, Object> r : ultimosRows) {
            ultimosPorCanal.put(String.valueOf(r.get("canal")), r);
        }

        List<Map<String, Object>> resultado = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            String otroDni = String.valueOf(row.get("dni")).trim();
            String canalDm = construirCanalDm(cleanMiDni, otroDni);
            Map<String, Object> ultimo = ultimosPorCanal.get(canalDm);

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("dni", otroDni);
            item.put("nombre", String.valueOf(row.get("nombre_completo")).trim());
            item.put("rol", String.valueOf(row.get("cod_cargo")).trim());
            item.put("nombreCargo", row.get("nombre_cargo"));
            item.put("correo", row.get("correo"));
            item.put("canalDm", canalDm);
            item.put("enLinea", onlineDnis.contains(otroDni));
            item.put("ultimoMensaje", construirPreviewContacto(ultimo));
            item.put("ultimaFecha", ultimo != null && ultimo.get("fecha_envio") != null
                    ? ultimo.get("fecha_envio").toString()
                    : null);
            resultado.add(item);
        }

        resultado.sort((a, b) -> {
            boolean onA = Boolean.TRUE.equals(a.get("enLinea"));
            boolean onB = Boolean.TRUE.equals(b.get("enLinea"));
            if (onA != onB) return onA ? -1 : 1;
            String fA = a.get("ultimaFecha") != null ? a.get("ultimaFecha").toString() : "";
            String fB = b.get("ultimaFecha") != null ? b.get("ultimaFecha").toString() : "";
            if (!fA.equals(fB)) return fB.compareTo(fA);
            return String.valueOf(a.get("nombre")).compareToIgnoreCase(String.valueOf(b.get("nombre")));
        });

        return resultado;
    }

    @Transactional
    public ChatMensaje guardarYDifundir(
            String remitenteDni,
            String remitenteNombre,
            String remitenteRol,
            String canalSolicitado,
            String contenidoRaw) {
        Map<String, Object> body = new HashMap<>();
        body.put("canal", canalSolicitado);
        body.put("contenido", contenidoRaw);
        body.put("tipoMensaje", "TEXT");
        return guardarYDifundirAvanzado(remitenteDni, remitenteNombre, remitenteRol, body);
    }

    @Transactional
    public ChatMensaje guardarYDifundirAvanzado(
            String remitenteDni,
            String remitenteNombre,
            String remitenteRol,
            Map<String, Object> body) {

        String canalSolicitado = str(body.get("canal"));
        String canal = SecuritySanitizer.validarCanalChat(canalSolicitado);
        if (!SecuritySanitizer.usuarioPerteneceACanal(canal, remitenteDni)) {
            throw new ForbiddenException("No tiene permiso para escribir en esta conversación privada.");
        }

        String tipoRaw = str(body.get("tipoMensaje")).toUpperCase();
        String tipo = TIPOS_MENSAJE.contains(tipoRaw) ? tipoRaw : "TEXT";

        String contenidoLimpio = SecuritySanitizer.limpiarTexto(str(body.get("contenido")), 780);
        if (contenidoLimpio == null) contenidoLimpio = "";

        String archivoData = null;
        String archivoNombre = null;
        String archivoMime = null;
        Integer audioDuracion = null;
        BigDecimal lat = null;
        BigDecimal lng = null;
        String ubicacionEtiqueta = null;

        switch (tipo) {
            case "TEXT" -> {
                if (contenidoLimpio.isBlank()) {
                    throw new BusinessRuleException("El mensaje no puede estar vacío.");
                }
            }
            case "IMAGE", "FILE", "AUDIO" -> {
                archivoData = SecuritySanitizer.validarAdjuntoChat(str(body.get("archivoData")), MAX_MEDIA_CHARS);
                if (archivoData == null) {
                    throw new BusinessRuleException("Debe adjuntar un archivo o audio válido.");
                }
                archivoNombre = SecuritySanitizer.limpiarTexto(str(body.get("archivoNombre")), 160);
                archivoMime = SecuritySanitizer.limpiarTexto(str(body.get("archivoMime")), 75);
                if ("AUDIO".equals(tipo)) {
                    audioDuracion = parseIntSafe(body.get("audioDuracion"), 1, 180);
                    if (contenidoLimpio.isBlank()) {
                        contenidoLimpio = "Nota de voz (" + formatSegundos(audioDuracion) + ")";
                    }
                } else if (contenidoLimpio.isBlank()) {
                    contenidoLimpio = "IMAGE".equals(tipo)
                            ? (archivoNombre != null && !archivoNombre.isBlank() ? archivoNombre : "Imagen adjunta")
                            : (archivoNombre != null && !archivoNombre.isBlank() ? archivoNombre : "Documento adjunto");
                }
            }
            case "LOCATION" -> {
                lat = parseCoord(body.get("latitud"), -90, 90);
                lng = parseCoord(body.get("longitud"), -180, 180);
                if (lat == null || lng == null) {
                    throw new BusinessRuleException("Coordenadas GPS inválidas.");
                }
                ubicacionEtiqueta = SecuritySanitizer.limpiarTexto(str(body.get("ubicacionEtiqueta")), 170);
                if (ubicacionEtiqueta == null || ubicacionEtiqueta.isBlank()) {
                    ubicacionEtiqueta = "Ubicación compartida en tiempo real";
                }
                if (contenidoLimpio.isBlank()) {
                    contenidoLimpio = ubicacionEtiqueta;
                }
            }
            default -> { }
        }

        // Resolver cita / respuesta a mensaje anterior en el mismo canal
        Long replyToId = parseLongSafe(body.get("replyToId"));
        String replyToNombre = null;
        String replyToPreview = null;
        if (replyToId != null) {
            ChatMensaje original = chatMensajeRepository.findById(replyToId).orElse(null);
            if (original != null && canal.equals(original.getCanal())) {
                replyToNombre = original.getRemitenteNombre();
                replyToPreview = Boolean.TRUE.equals(original.getEliminadoTodos())
                        ? "Mensaje eliminado"
                        : resumirMensaje(original);
            } else {
                replyToId = null;
            }
        }

        String nombreFinal = remitenteNombre;
        if (nombreFinal == null || nombreFinal.isBlank()) {
            nombreFinal = buscarNombrePorDni(remitenteDni);
        }

        ChatMensaje msg = new ChatMensaje();
        msg.setCanal(canal);
        msg.setRemitenteDni(remitenteDni);
        msg.setRemitenteNombre(SecuritySanitizer.limpiarTexto(nombreFinal, 120));
        msg.setRemitenteRol(remitenteRol != null ? remitenteRol.toUpperCase() : "CHOFER");
        msg.setContenido(contenidoLimpio);
        msg.setCodigoValeRef(SecuritySanitizer.extraerCodigoVale(contenidoLimpio));
        msg.setTipoMensaje(tipo);
        msg.setArchivoNombre(archivoNombre);
        msg.setArchivoMime(archivoMime);
        msg.setArchivoData(archivoData);
        msg.setAudioDuracion(audioDuracion);
        msg.setLatitud(lat);
        msg.setLongitud(lng);
        msg.setUbicacionEtiqueta(ubicacionEtiqueta);
        msg.setReplyToId(replyToId);
        msg.setReplyToNombre(replyToNombre);
        msg.setReplyToPreview(replyToPreview);
        msg.setEliminadoTodos(false);
        msg.setOcultoParaDnis("");
        msg.setReacciones("");
        msg.setFechaEnvio(LocalDateTime.now());

        ChatMensaje saved = chatMensajeRepository.save(msg);
        realtimeEventService.publicarMensajeChat(saved);
        return saved;
    }

    @Transactional
    public Map<String, Object> eliminarMensaje(Long idMensaje, String modoRaw, String actorDni, String actorRol) {
        ChatMensaje msg = chatMensajeRepository.findById(idMensaje)
                .orElseThrow(() -> new ResourceNotFoundException("Mensaje no encontrado."));

        if (!SecuritySanitizer.usuarioPerteneceACanal(msg.getCanal(), actorDni)) {
            throw new ForbiddenException("No tiene permiso sobre esta conversación.");
        }

        String modo = modoRaw != null ? modoRaw.trim().toUpperCase() : "PARA_MI";
        String cleanDni = actorDni.trim();

        if ("PARA_TODOS".equals(modo)) {
            boolean esPropio = cleanDni.equals(msg.getRemitenteDni() != null ? msg.getRemitenteDni().trim() : "");
            boolean esAdmin = "ADMIN".equalsIgnoreCase(actorRol);
            if (!esPropio && !esAdmin) {
                throw new ForbiddenException("Solo el autor del mensaje o un Administrador puede eliminarlo para todos.");
            }
            msg.setEliminadoTodos(true);
            msg.setContenido("Este mensaje fue eliminado");
            msg.setTipoMensaje("TEXT");
            msg.setArchivoData(null);
            msg.setArchivoNombre(null);
            msg.setArchivoMime(null);
            msg.setAudioDuracion(null);
            msg.setLatitud(null);
            msg.setLongitud(null);
            msg.setUbicacionEtiqueta(null);
            msg.setCodigoValeRef(null);
            msg.setReacciones("");
            ChatMensaje saved = chatMensajeRepository.saveAndFlush(msg);
            realtimeEventService.publicarMensajeActualizado(saved);
            return Map.of("mensaje", "Mensaje eliminado para todos", "idMensaje", idMensaje, "modo", "PARA_TODOS");
        }

        // PARA_MI: oculta solo para este usuario en BD
        Set<String> ocultos = new LinkedHashSet<>();
        if (msg.getOcultoParaDnis() != null && !msg.getOcultoParaDnis().isBlank()) {
            for (String d : msg.getOcultoParaDnis().split(",")) {
                if (!d.isBlank()) ocultos.add(d.trim());
            }
        }
        ocultos.add(cleanDni);
        String joined = String.join(",", ocultos);
        if (joined.length() > 395) {
            joined = joined.substring(0, 395);
        }
        msg.setOcultoParaDnis(joined);
        chatMensajeRepository.saveAndFlush(msg);
        return Map.of("mensaje", "Mensaje eliminado para ti", "idMensaje", idMensaje, "modo", "PARA_MI");
    }

    @Transactional
    public ChatMensaje alternarReaccion(Long idMensaje, String emojiRaw, String actorDni) {
        ChatMensaje msg = chatMensajeRepository.findById(idMensaje)
                .orElseThrow(() -> new ResourceNotFoundException("Mensaje no encontrado."));

        if (!SecuritySanitizer.usuarioPerteneceACanal(msg.getCanal(), actorDni)) {
            throw new ForbiddenException("No tiene permiso sobre esta conversación.");
        }
        if (Boolean.TRUE.equals(msg.getEliminadoTodos())) {
            throw new BusinessRuleException("No se puede reaccionar a un mensaje eliminado.");
        }

        String emoji = SecuritySanitizer.validarReaccion(emojiRaw);
        String cleanDni = actorDni.trim();

        // Formato compacto: "👍:40000001,40112233|🔥:41223344"
        Map<String, Set<String>> map = parsearReacciones(msg.getReacciones());
        Set<String> dnis = map.computeIfAbsent(emoji, k -> new LinkedHashSet<>());
        if (dnis.contains(cleanDni)) {
            dnis.remove(cleanDni);
            if (dnis.isEmpty()) map.remove(emoji);
        } else {
            dnis.add(cleanDni);
        }

        String serialized = serializarReacciones(map);
        msg.setReacciones(serialized);
        ChatMensaje saved = chatMensajeRepository.saveAndFlush(msg);
        realtimeEventService.publicarMensajeActualizado(saved);
        return saved;
    }

    public String buscarNombrePorDni(String dni) {
        try {
            List<String> rows = jdbcTemplate.query(
                    """
                    SELECT TRIM(COALESCE(p.nombre,'') || ' ' || COALESCE(p.ap_paterno,'') || ' ' || COALESCE(p.ap_materno,''))
                    FROM trabajador t
                    JOIN persona p ON p.codigo_persona = t.codigo_persona
                    WHERE TRIM(t.dni) = TRIM(?)
                    """,
                    (rs, rowNum) -> rs.getString(1),
                    dni
            );
            if (!rows.isEmpty() && rows.get(0) != null && !rows.get(0).isBlank()) {
                return rows.get(0).trim();
            }
        } catch (Exception ignored) {
        }
        return "Usuario " + dni;
    }

    public static String construirCanalDm(String dniA, String dniB) {
        String a = dniA.trim();
        String b = dniB.trim();
        return a.compareTo(b) < 0 ? "dm:" + a + ":" + b : "dm:" + b + ":" + a;
    }

    private boolean estaOcultoPara(ChatMensaje msg, String dni) {
        if (dni == null || dni.isBlank() || msg.getOcultoParaDnis() == null || msg.getOcultoParaDnis().isBlank()) {
            return false;
        }
        return Arrays.stream(msg.getOcultoParaDnis().split(","))
                .map(String::trim)
                .anyMatch(dni::equals);
    }

    private String construirPreviewContacto(Map<String, Object> ultimo) {
        if (ultimo == null) return null;
        if (Boolean.TRUE.equals(ultimo.get("eliminado_todos"))) {
            return "🚫 Mensaje eliminado";
        }
        String tipo = ultimo.get("tipo_mensaje") != null ? ultimo.get("tipo_mensaje").toString() : "TEXT";
        String contenido = ultimo.get("contenido") != null ? ultimo.get("contenido").toString() : "";
        return switch (tipo) {
            case "AUDIO" -> "🎙️ Nota de voz";
            case "IMAGE" -> "📷 Foto · " + contenido;
            case "FILE" -> "📎 " + (ultimo.get("archivo_nombre") != null ? ultimo.get("archivo_nombre") : contenido);
            case "LOCATION" -> "📍 " + contenido;
            default -> contenido;
        };
    }

    private String resumirMensaje(ChatMensaje m) {
        String tipo = m.getTipoMensaje() != null ? m.getTipoMensaje() : "TEXT";
        String base = switch (tipo) {
            case "AUDIO" -> "🎙️ Nota de voz (" + formatSegundos(m.getAudioDuracion()) + ")";
            case "IMAGE" -> "📷 Foto" + (m.getContenido() != null && !m.getContenido().isBlank() ? " · " + m.getContenido() : "");
            case "FILE" -> "📎 " + (m.getArchivoNombre() != null ? m.getArchivoNombre() : "Archivo adjunto");
            case "LOCATION" -> "📍 " + (m.getUbicacionEtiqueta() != null ? m.getUbicacionEtiqueta() : "Ubicación GPS");
            default -> m.getContenido() != null ? m.getContenido() : "";
        };
        return base.length() > 180 ? base.substring(0, 177) + "..." : base;
    }

    private Map<String, Set<String>> parsearReacciones(String raw) {
        Map<String, Set<String>> map = new LinkedHashMap<>();
        if (raw == null || raw.isBlank()) return map;
        for (String group : raw.split("\\|")) {
            int idx = group.indexOf(':');
            if (idx <= 0) continue;
            String emoji = group.substring(0, idx).trim();
            String[] dnis = group.substring(idx + 1).split(",");
            Set<String> set = new LinkedHashSet<>();
            for (String d : dnis) {
                if (!d.isBlank()) set.add(d.trim());
            }
            if (!set.isEmpty()) map.put(emoji, set);
        }
        return map;
    }

    private String serializarReacciones(Map<String, Set<String>> map) {
        List<String> parts = new ArrayList<>();
        for (Map.Entry<String, Set<String>> e : map.entrySet()) {
            if (!e.getValue().isEmpty()) {
                parts.add(e.getKey() + ":" + String.join(",", e.getValue()));
            }
        }
        String joined = String.join("|", parts);
        return joined.length() > 495 ? joined.substring(0, 495) : joined;
    }

    private String formatSegundos(Integer seg) {
        int s = seg == null || seg < 0 ? 0 : seg;
        return String.format("%d:%02d", s / 60, s % 60);
    }

    private String str(Object o) {
        return o == null ? "" : o.toString().trim();
    }

    private Integer parseIntSafe(Object o, int min, int max) {
        if (o == null) return min;
        try {
            int v = Integer.parseInt(o.toString().trim());
            return Math.max(min, Math.min(max, v));
        } catch (NumberFormatException ex) {
            return min;
        }
    }

    private Long parseLongSafe(Object o) {
        if (o == null) return null;
        try {
            return Long.parseLong(o.toString().trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private BigDecimal parseCoord(Object o, double min, double max) {
        if (o == null) return null;
        try {
            BigDecimal bd = new BigDecimal(o.toString().trim()).setScale(7, RoundingMode.HALF_UP);
            double d = bd.doubleValue();
            if (d < min || d > max) return null;
            return bd;
        } catch (Exception ex) {
            return null;
        }
    }
}
