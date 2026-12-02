package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.entity.ChatMensaje;
import com.servicios.abastecimiento.exception.ForbiddenException;
import com.servicios.abastecimiento.realtime.RealtimeEventService;
import com.servicios.abastecimiento.repository.ChatMensajeRepository;
import com.servicios.abastecimiento.security.SecuritySanitizer;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class ChatService {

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

        List<ChatMensaje> recientes = new ArrayList<>(
                chatMensajeRepository.findTop80ByCanalOrderByFechaEnvioDesc(canal)
        );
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

        // Último mensaje por cada canal privado del usuario
        List<Map<String, Object>> ultimosRows = jdbcTemplate.queryForList(
                """
                SELECT DISTINCT ON (canal)
                       canal, contenido, fecha_envio, remitente_dni
                FROM chat_mensajes
                WHERE canal LIKE 'dm:%'
                  AND (canal LIKE ? OR canal LIKE ?)
                ORDER BY canal, fecha_envio DESC
                """,
                "dm:" + cleanMiDni + ":%",
                "dm:%:" + cleanMiDni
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
            item.put("ultimoMensaje", ultimo != null ? ultimo.get("contenido") : null);
            item.put("ultimaFecha", ultimo != null && ultimo.get("fecha_envio") != null
                    ? ultimo.get("fecha_envio").toString()
                    : null);
            resultado.add(item);
        }

        // Ordenar: en línea primero, luego por actividad reciente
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

        String canal = SecuritySanitizer.validarCanalChat(canalSolicitado);
        if (!SecuritySanitizer.usuarioPerteneceACanal(canal, remitenteDni)) {
            throw new ForbiddenException("No tiene permiso para escribir en esta conversación privada.");
        }

        String contenido = SecuritySanitizer.limpiarTextoRequerido(contenidoRaw, 780, "mensaje");
        String codigoValeRef = SecuritySanitizer.extraerCodigoVale(contenido);

        String nombreFinal = remitenteNombre;
        if (nombreFinal == null || nombreFinal.isBlank()) {
            nombreFinal = buscarNombrePorDni(remitenteDni);
        }

        ChatMensaje msg = new ChatMensaje();
        msg.setCanal(canal);
        msg.setRemitenteDni(remitenteDni);
        msg.setRemitenteNombre(SecuritySanitizer.limpiarTexto(nombreFinal, 120));
        msg.setRemitenteRol(remitenteRol != null ? remitenteRol.toUpperCase() : "CHOFER");
        msg.setContenido(contenido);
        msg.setCodigoValeRef(codigoValeRef);
        msg.setFechaEnvio(LocalDateTime.now());

        ChatMensaje saved = chatMensajeRepository.save(msg);
        realtimeEventService.publicarMensajeChat(saved);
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
}
