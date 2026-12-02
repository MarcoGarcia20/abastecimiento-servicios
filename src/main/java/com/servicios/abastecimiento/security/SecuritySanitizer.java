package com.servicios.abastecimiento.security;

import com.servicios.abastecimiento.exception.BusinessRuleException;

import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Utilidad centralizada de sanitización y validación defensiva
 * contra ataques XSS, inyección de HTML/scripts y cargas maliciosas.
 */
public final class SecuritySanitizer {

    private static final Pattern SCRIPT_BLOCK = Pattern.compile(
            "(?is)<\\s*(script|iframe|object|embed|style|svg)[^>]*>.*?<\\s*/\\s*\\1\\s*>"
    );
    private static final Pattern HTML_TAG = Pattern.compile("(?is)<[^>]+>");
    private static final Pattern DANGEROUS_URI = Pattern.compile("(?i)(javascript|vbscript|data\\s*:\\s*text/html)\\s*:");
    private static final Pattern EVENT_HANDLER = Pattern.compile("(?i)on[a-z]{2,20}\\s*=");
    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\p{Cntrl}&&[^\n\t]]");
    private static final Pattern SAFE_IMAGE_DATA_URL = Pattern.compile(
            "^data:image/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\\r\\n]+$"
    );
    private static final Pattern SAFE_CHAT_MEDIA_URL = Pattern.compile(
            "^data:(image/(png|jpeg|jpg|webp|gif)|audio/(webm|ogg|mp4|mpeg|wav|aac)(;codecs=[a-zA-Z0-9._-]+)?|application/pdf|text/plain|application/vnd\\.openxmlformats-officedocument\\.spreadsheetml\\.sheet|application/vnd\\.ms-excel|application/msword|application/vnd\\.openxmlformats-officedocument\\.wordprocessingml\\.document);base64,[A-Za-z0-9+/=\\r\\n]+$"
    );
    private static final Set<String> REACCIONES_PERMITIDAS = Set.of("👍", "❤️", "😂", "🔥", "✅", "😮");
    private static final Pattern VALE_MENTION = Pattern.compile("#(\\d{10})");
    private static final Pattern DM_CANAL_PATTERN = Pattern.compile("^dm:(\\d{8}):(\\d{8})$");
    private static final Set<String> CANALES_PERMITIDOS = Set.of("general", "despacho", "alertas");

    private SecuritySanitizer() {
    }

    /**
     * Limpia texto libre eliminando etiquetas HTML, scripts embebidos,
     * protocolos peligrosos y caracteres de control, acotando la longitud máxima.
     */
    public static String limpiarTexto(String input, int maxLen) {
        if (input == null) {
            return null;
        }
        String clean = input.replace("\u0000", "");
        clean = CONTROL_CHARS.matcher(clean).replaceAll("");
        clean = SCRIPT_BLOCK.matcher(clean).replaceAll("");
        clean = HTML_TAG.matcher(clean).replaceAll("");
        clean = DANGEROUS_URI.matcher(clean).replaceAll("");
        clean = EVENT_HANDLER.matcher(clean).replaceAll("");
        clean = clean.trim();
        if (clean.length() > maxLen) {
            clean = clean.substring(0, maxLen).trim();
        }
        return clean;
    }

    /**
     * Limpia texto obligatorio; lanza error si queda vacío tras sanitizar.
     */
    public static String limpiarTextoRequerido(String input, int maxLen, String nombreCampo) {
        String clean = limpiarTexto(input, maxLen);
        if (clean == null || clean.isBlank()) {
            throw new BusinessRuleException("El campo '" + nombreCampo + "' contiene un valor inválido o vacío.");
        }
        return clean;
    }

    /**
     * Valida que una firma digital o fotografía en Base64 sea estrictamente
     * PNG/JPEG/WEBP (bloqueando SVG con scripts o HTML embebido) y respete límite de tamaño.
     */
    public static String validarImagenBase64(String dataUrl, int maxChars, String etiqueta) {
        if (dataUrl == null || dataUrl.isBlank()) {
            return null;
        }
        String trimmed = dataUrl.trim();
        if (trimmed.length() > maxChars) {
            throw new BusinessRuleException(
                    "La imagen de " + etiqueta + " excede el tamaño máximo permitido."
            );
        }
        if (!SAFE_IMAGE_DATA_URL.matcher(trimmed).matches()) {
            throw new BusinessRuleException(
                    "Formato de imagen no permitido para " + etiqueta + ". Solo PNG, JPG o WEBP."
            );
        }
        return trimmed;
    }

    /**
     * Valida adjuntos del chat (imágenes, notas de voz, PDF, Excel, Word, TXT) en Base64
     * bloqueando HTML, SVG ejecutable o cargas que superen el límite seguro.
     */
    public static String validarAdjuntoChat(String dataUrl, int maxChars) {
        if (dataUrl == null || dataUrl.isBlank()) {
            return null;
        }
        String trimmed = dataUrl.trim();
        if (trimmed.length() > maxChars) {
            throw new BusinessRuleException("El archivo o audio adjunto excede el tamaño máximo permitido (2 MB).");
        }
        if (!SAFE_CHAT_MEDIA_URL.matcher(trimmed).matches()) {
            throw new BusinessRuleException(
                    "Tipo de archivo no permitido por seguridad. Solo imágenes, audios, PDF, Excel, Word o TXT."
            );
        }
        return trimmed;
    }

    public static String validarReaccion(String emoji) {
        if (emoji == null || !REACCIONES_PERMITIDAS.contains(emoji.trim())) {
            throw new BusinessRuleException("Reacción no permitida.");
        }
        return emoji.trim();
    }

    /**
     * Valida canales grupales de lista blanca o canales privados 1-a-1 (`dm:dniMenor:dniMayor`).
     */
    public static String validarCanalChat(String canal) {
        if (canal == null || canal.isBlank()) {
            return "general";
        }
        String normalized = canal.trim().toLowerCase();
        if (CANALES_PERMITIDOS.contains(normalized)) {
            return normalized;
        }
        Matcher m = DM_CANAL_PATTERN.matcher(normalized);
        if (m.matches()) {
            String a = m.group(1);
            String b = m.group(2);
            if (!a.equals(b)) {
                return a.compareTo(b) < 0 ? "dm:" + a + ":" + b : "dm:" + b + ":" + a;
            }
        }
        return "general";
    }

    public static boolean esCanalPrivado(String canal) {
        return canal != null && DM_CANAL_PATTERN.matcher(canal).matches();
    }

    public static String[] participantesCanalPrivado(String canal) {
        if (canal == null) {
            return null;
        }
        Matcher m = DM_CANAL_PATTERN.matcher(canal);
        if (!m.matches()) {
            return null;
        }
        return new String[]{m.group(1), m.group(2)};
    }

    public static boolean usuarioPerteneceACanal(String canal, String dniUsuario) {
        if (!esCanalPrivado(canal)) {
            return true;
        }
        if (dniUsuario == null) {
            return false;
        }
        String cleanDni = dniUsuario.trim();
        String[] parts = participantesCanalPrivado(canal);
        return parts != null && (parts[0].equals(cleanDni) || parts[1].equals(cleanDni));
    }

    /**
     * Extrae la primera mención a un vale (#2026110025) de un mensaje de chat.
     */
    public static String extraerCodigoVale(String texto) {
        if (texto == null) {
            return null;
        }
        Matcher m = VALE_MENTION.matcher(texto);
        return m.find() ? m.group(1) : null;
    }
}
