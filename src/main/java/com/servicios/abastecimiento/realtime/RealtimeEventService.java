package com.servicios.abastecimiento.realtime;

import com.servicios.abastecimiento.entity.ChatMensaje;
import com.servicios.abastecimiento.security.SecuritySanitizer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Hub central de eventos WebSocket en tiempo real:
 * - Presencia de usuarios conectados
 * - Chat operativo en vivo e indicador "está escribiendo..."
 * - Sincronización instantánea de cambios de estado de vales y administración
 */
@Service
public class RealtimeEventService {

    private static final Logger log = LoggerFactory.getLogger(RealtimeEventService.class);
    private static final DateTimeFormatter ISO = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    public record ConnectedClient(WebSocketSession session, String dni, String nombre, String rol) {
    }

    private final Map<String, ConnectedClient> sessions = new ConcurrentHashMap<>();

    public void registrarSesion(WebSocketSession session, String dni, String nombre, String rol) {
        sessions.put(session.getId(), new ConnectedClient(session, dni, nombre, rol));
        difundirPresencia();
    }

    public ConnectedClient obtenerCliente(String sessionId) {
        return sessions.get(sessionId);
    }

    public void eliminarSesion(String sessionId) {
        ConnectedClient removed = sessions.remove(sessionId);
        if (removed != null) {
            // Limpiar indicador de escritura si el usuario cerró la pestaña mientras escribía
            difundirEscribiendo(sessionId, removed.dni(), removed.nombre(), removed.rol(), "general", false);
            difundirEscribiendo(sessionId, removed.dni(), removed.nombre(), removed.rol(), "despacho", false);
            difundirEscribiendo(sessionId, removed.dni(), removed.nombre(), removed.rol(), "alertas", false);
            difundirPresencia();
        }
    }

    public List<Map<String, Object>> listarUsuariosConectados() {
        Map<String, Map<String, Object>> unicos = new LinkedHashMap<>();
        for (ConnectedClient client : sessions.values()) {
            if (client.session().isOpen()) {
                unicos.putIfAbsent(client.dni(), Map.of(
                        "dni", client.dni(),
                        "nombre", client.nombre(),
                        "rol", client.rol()
                ));
            }
        }
        return new ArrayList<>(unicos.values());
    }

    public void difundirPresencia() {
        List<Map<String, Object>> usuarios = listarUsuariosConectados();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "PRESENCE_UPDATE");
        payload.put("onlineCount", usuarios.size());
        payload.put("usuarios", usuarios);
        payload.put("timestamp", LocalDateTime.now().format(ISO));
        broadcast(payload, null);
    }

    public void publicarMensajeChat(ChatMensaje msg) {
        difundirChatPayload("CHAT_MESSAGE", msg);
    }

    public void publicarMensajeActualizado(ChatMensaje msg) {
        difundirChatPayload("CHAT_MESSAGE_UPDATED", msg);
    }

    private void difundirChatPayload(String eventType, ChatMensaje msg) {
        Map<String, Object> data = serializarMensaje(msg);
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", eventType);
        payload.put("mensaje", data);

        if (SecuritySanitizer.esCanalPrivado(msg.getCanal())) {
            String[] participantes = SecuritySanitizer.participantesCanalPrivado(msg.getCanal());
            broadcastToDnis(payload, null, participantes);
        } else {
            broadcast(payload, null);
        }
    }

    private Map<String, Object> serializarMensaje(ChatMensaje msg) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("idMensaje", msg.getIdMensaje());
        data.put("canal", msg.getCanal());
        data.put("remitenteDni", msg.getRemitenteDni());
        data.put("remitenteNombre", msg.getRemitenteNombre());
        data.put("remitenteRol", msg.getRemitenteRol());
        data.put("contenido", msg.getContenido());
        data.put("codigoValeRef", msg.getCodigoValeRef());
        data.put("fechaEnvio", msg.getFechaEnvio() != null ? msg.getFechaEnvio().format(ISO) : LocalDateTime.now().format(ISO));
        data.put("tipoMensaje", msg.getTipoMensaje() != null ? msg.getTipoMensaje() : "TEXT");
        data.put("archivoNombre", msg.getArchivoNombre());
        data.put("archivoMime", msg.getArchivoMime());
        data.put("archivoData", msg.getArchivoData());
        data.put("audioDuracion", msg.getAudioDuracion());
        data.put("latitud", msg.getLatitud());
        data.put("longitud", msg.getLongitud());
        data.put("ubicacionEtiqueta", msg.getUbicacionEtiqueta());
        data.put("replyToId", msg.getReplyToId());
        data.put("replyToNombre", msg.getReplyToNombre());
        data.put("replyToPreview", msg.getReplyToPreview());
        data.put("eliminadoTodos", Boolean.TRUE.equals(msg.getEliminadoTodos()));
        data.put("reacciones", msg.getReacciones() != null ? msg.getReacciones() : "");
        return data;
    }

    public void difundirEscribiendo(
            String senderSessionId,
            String dni,
            String nombre,
            String rol,
            String canal,
            boolean escribiendo) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "TYPING");
        payload.put("canal", canal);
        payload.put("dni", dni);
        payload.put("nombre", nombre);
        payload.put("rol", rol);
        payload.put("escribiendo", escribiendo);

        if (SecuritySanitizer.esCanalPrivado(canal)) {
            if (!SecuritySanitizer.usuarioPerteneceACanal(canal, dni)) {
                return;
            }
            String[] participantes = SecuritySanitizer.participantesCanalPrivado(canal);
            broadcastToDnis(payload, senderSessionId, participantes);
        } else {
            broadcast(payload, senderSessionId);
        }
    }

    /**
     * Publica un cambio de estado de vale o evento operativo en vivo a todas las pestañas conectadas.
     */
    public void publicarEventoVale(
            String accion,
            String codigoVale,
            Integer estadoNuevo,
            String actorNombre,
            String mensaje) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", "VALE_EVENTO");
        payload.put("accion", accion);
        payload.put("codigoVale", codigoVale);
        payload.put("estadoNuevo", estadoNuevo);
        payload.put("actorNombre", actorNombre != null ? actorNombre : "Sistema");
        payload.put("mensaje", mensaje);
        payload.put("timestamp", LocalDateTime.now().format(ISO));
        broadcast(payload, null);
    }

    public void enviarDirecto(WebSocketSession session, Map<String, Object> payload) {
        if (session == null || !session.isOpen()) {
            return;
        }
        String json = toJson(payload);
        synchronized (session) {
            try {
                if (session.isOpen()) {
                    session.sendMessage(new TextMessage(json));
                }
            } catch (IOException ex) {
                log.debug("Error enviando frame WS directo a {}: {}", session.getId(), ex.getMessage());
            }
        }
    }

    private void broadcastToDnis(Map<String, Object> payload, String excludeSessionId, String[] allowedDnis) {
        if (allowedDnis == null || allowedDnis.length == 0) {
            return;
        }
        String json = toJson(payload);
        TextMessage textMessage = new TextMessage(json);

        for (Map.Entry<String, ConnectedClient> entry : sessions.entrySet()) {
            if (excludeSessionId != null && excludeSessionId.equals(entry.getKey())) {
                continue;
            }
            ConnectedClient client = entry.getValue();
            boolean allowed = false;
            for (String targetDni : allowedDnis) {
                if (targetDni != null && targetDni.equals(client.dni())) {
                    allowed = true;
                    break;
                }
            }
            if (!allowed) {
                continue;
            }
            WebSocketSession session = client.session();
            if (!session.isOpen()) {
                sessions.remove(entry.getKey());
                continue;
            }
            synchronized (session) {
                try {
                    if (session.isOpen()) {
                        session.sendMessage(textMessage);
                    }
                } catch (IOException ex) {
                    log.debug("Cerrando sesión WS desconectada {}: {}", entry.getKey(), ex.getMessage());
                    sessions.remove(entry.getKey());
                }
            }
        }
    }

    private void broadcast(Map<String, Object> payload, String excludeSessionId) {
        String json = toJson(payload);
        TextMessage textMessage = new TextMessage(json);

        for (Map.Entry<String, ConnectedClient> entry : sessions.entrySet()) {
            if (excludeSessionId != null && excludeSessionId.equals(entry.getKey())) {
                continue;
            }
            WebSocketSession session = entry.getValue().session();
            if (!session.isOpen()) {
                sessions.remove(entry.getKey());
                continue;
            }
            synchronized (session) {
                try {
                    if (session.isOpen()) {
                        session.sendMessage(textMessage);
                    }
                } catch (IOException ex) {
                    log.debug("Cerrando sesión WS desconectada {}: {}", entry.getKey(), ex.getMessage());
                    sessions.remove(entry.getKey());
                }
            }
        }
    }

    /**
     * Serializador JSON ligero compatible con cualquier versión de Spring Boot / Jackson.
     */
    @SuppressWarnings("unchecked")
    public static String toJson(Object value) {
        if (value == null) {
            return "null";
        }
        if (value instanceof String s) {
            return "\"" + escapeJson(s) + "\"";
        }
        if (value instanceof Number || value instanceof Boolean) {
            return value.toString();
        }
        if (value instanceof Map<?, ?> map) {
            StringBuilder sb = new StringBuilder("{");
            boolean first = true;
            for (Map.Entry<?, ?> entry : map.entrySet()) {
                if (!first) sb.append(',');
                first = false;
                sb.append('"').append(escapeJson(String.valueOf(entry.getKey()))).append("\":");
                sb.append(toJson(entry.getValue()));
            }
            sb.append('}');
            return sb.toString();
        }
        if (value instanceof Iterable<?> list) {
            StringBuilder sb = new StringBuilder("[");
            boolean first = true;
            for (Object item : list) {
                if (!first) sb.append(',');
                first = false;
                sb.append(toJson(item));
            }
            sb.append(']');
            return sb.toString();
        }
        return "\"" + escapeJson(value.toString()) + "\"";
    }

    private static String escapeJson(String s) {
        StringBuilder sb = new StringBuilder(s.length() + 8);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\b' -> sb.append("\\b");
                case '\f' -> sb.append("\\f");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> {
                    if (c < 0x20) {
                        sb.append(String.format("\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
                }
            }
        }
        return sb.toString();
    }
}
