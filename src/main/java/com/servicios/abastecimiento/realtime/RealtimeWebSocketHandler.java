package com.servicios.abastecimiento.realtime;

import com.servicios.abastecimiento.security.SecuritySanitizer;
import com.servicios.abastecimiento.service.ChatService;
import com.servicios.abastecimiento.service.JwtTokenService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Manejador WebSocket autenticado con JWT (`/ws/realtime?token=...`).
 * Gestiona chat en vivo, indicador "está escribiendo..." con 3 puntos y eventos en tiempo real.
 */
@Component
public class RealtimeWebSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(RealtimeWebSocketHandler.class);
    private static final Pattern JSON_STR = Pattern.compile("\"([a-zA-Z0-9_]+)\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
    private static final Pattern JSON_BOOL = Pattern.compile("\"([a-zA-Z0-9_]+)\"\\s*:\\s*(true|false)");

    private final JwtTokenService jwtTokenService;
    private final RealtimeEventService realtimeEventService;
    private final ChatService chatService;

    public RealtimeWebSocketHandler(
            JwtTokenService jwtTokenService,
            RealtimeEventService realtimeEventService,
            ChatService chatService) {
        this.jwtTokenService = jwtTokenService;
        this.realtimeEventService = realtimeEventService;
        this.chatService = chatService;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String token = extraerParametro(session.getUri(), "token");
        if (token == null || token.isBlank()) {
            session.close(CloseStatus.POLICY_VIOLATION.withReason("Token requerido"));
            return;
        }

        try {
            JwtTokenService.TokenClaims claims = jwtTokenService.validarToken(token);
            String dni = claims.dni();
            String rol = claims.cargo() != null ? claims.cargo().toUpperCase() : "CHOFER";
            String nombre = chatService.buscarNombrePorDni(dni);

            realtimeEventService.registrarSesion(session, dni, nombre, rol);
            realtimeEventService.enviarDirecto(session, Map.of(
                    "type", "CONNECTED",
                    "dni", dni,
                    "nombre", nombre,
                    "rol", rol
            ));
        } catch (Exception ex) {
            log.debug("Conexión WebSocket rechazada por token inválido: {}", ex.getMessage());
            session.close(CloseStatus.POLICY_VIOLATION.withReason("Sesión inválida"));
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        RealtimeEventService.ConnectedClient client = realtimeEventService.obtenerCliente(session.getId());
        if (client == null) {
            return;
        }

        String payload = message.getPayload();
        if (payload == null || payload.length() > 4096) {
            return;
        }

        String type = leerCampoTexto(payload, "type");
        if (type == null) {
            return;
        }

        switch (type) {
            case "PING" -> realtimeEventService.enviarDirecto(session, Map.of("type", "PONG"));
            case "TYPING" -> {
                String canal = SecuritySanitizer.validarCanalChat(leerCampoTexto(payload, "canal"));
                boolean escribiendo = leerCampoBoolean(payload, "escribiendo");
                realtimeEventService.difundirEscribiendo(
                        session.getId(),
                        client.dni(),
                        client.nombre(),
                        client.rol(),
                        canal,
                        escribiendo
                );
            }
            case "CHAT_SEND" -> {
                String canal = SecuritySanitizer.validarCanalChat(leerCampoTexto(payload, "canal"));
                String contenido = leerCampoTexto(payload, "contenido");
                if (contenido != null && !contenido.isBlank()) {
                    try {
                        chatService.guardarYDifundir(
                                client.dni(),
                                client.nombre(),
                                client.rol(),
                                canal,
                                contenido
                        );
                        realtimeEventService.difundirEscribiendo(
                                session.getId(),
                                client.dni(),
                                client.nombre(),
                                client.rol(),
                                canal,
                                false
                        );
                    } catch (Exception ex) {
                        realtimeEventService.enviarDirecto(session, Map.of(
                                "type", "ERROR",
                                "mensaje", ex.getMessage() != null ? ex.getMessage() : "No se pudo enviar el mensaje."
                        ));
                    }
                }
            }
            default -> { }
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        realtimeEventService.eliminarSesion(session.getId());
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        realtimeEventService.eliminarSesion(session.getId());
    }

    private String extraerParametro(URI uri, String key) {
        if (uri == null || uri.getRawQuery() == null) {
            return null;
        }
        for (String pair : uri.getRawQuery().split("&")) {
            int idx = pair.indexOf('=');
            if (idx > 0 && key.equals(pair.substring(0, idx))) {
                return URLDecoder.decode(pair.substring(idx + 1), StandardCharsets.UTF_8);
            }
        }
        return null;
    }

    private String leerCampoTexto(String json, String field) {
        Matcher m = JSON_STR.matcher(json);
        while (m.find()) {
            if (field.equals(m.group(1))) {
                return unescapeJson(m.group(2));
            }
        }
        return null;
    }

    private boolean leerCampoBoolean(String json, String field) {
        Matcher m = JSON_BOOL.matcher(json);
        while (m.find()) {
            if (field.equals(m.group(1))) {
                return "true".equals(m.group(2));
            }
        }
        return false;
    }

    private String unescapeJson(String s) {
        return s.replace("\\n", "\n")
                .replace("\\r", "\r")
                .replace("\\t", "\t")
                .replace("\\\"", "\"")
                .replace("\\\\", "\\");
    }
}
