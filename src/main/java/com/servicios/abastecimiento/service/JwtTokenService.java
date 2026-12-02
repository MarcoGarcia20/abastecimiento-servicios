package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.exception.UnauthorizedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Emite y valida tokens JWT (HMAC-SHA256) usando exclusivamente la librería estándar de Java.
 */
@Service
public class JwtTokenService {

    private static final String HEADER_B64 = Base64.getUrlEncoder()
            .withoutPadding()
            .encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));

    private static final long EXPIRATION_SECONDS = 60L * 60L * 12L; // 12 horas
    private static final Pattern STRING_CLAIM = Pattern.compile("\"([a-zA-Z]+)\":\"([^\"]*)\"");
    private static final Pattern LONG_CLAIM = Pattern.compile("\"exp\":(\\d+)");

    private final byte[] secretBytes;

    public JwtTokenService(
            @Value("${app.jwt.secret:Logistica360-SecretKey-2026-ControlCombustible-UNP}") String secret) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
    }

    public record TokenClaims(String dni, String cargo, String correo, long exp) {
    }

    public String generarToken(String dni, String cargo, String correo) {
        long exp = Instant.now().getEpochSecond() + EXPIRATION_SECONDS;
        String payloadJson = String.format(
                "{\"sub\":\"%s\",\"cargo\":\"%s\",\"correo\":\"%s\",\"exp\":%d}",
                escapar(dni),
                escapar(cargo),
                escapar(correo),
                exp
        );
        String payloadB64 = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));

        String signingInput = HEADER_B64 + "." + payloadB64;
        String signatureB64 = firmar(signingInput);
        return signingInput + "." + signatureB64;
    }

    public TokenClaims validarToken(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Token de sesión ausente.");
        }

        String[] parts = token.trim().split("\\.");
        if (parts.length != 3) {
            throw new UnauthorizedException("El token de sesión no es válido.");
        }

        if (!HEADER_B64.equals(parts[0])) {
            throw new UnauthorizedException("Algoritmo de token no autorizado.");
        }

        String signingInput = parts[0] + "." + parts[1];
        String expectedSig = firmar(signingInput);

        if (!MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                parts[2].getBytes(StandardCharsets.UTF_8))) {
            throw new UnauthorizedException("La firma del token de sesión no es válida.");
        }

        String payloadJson;
        try {
            payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            throw new UnauthorizedException("El contenido del token es inválido.");
        }

        String dni = null;
        String cargo = null;
        String correo = null;

        Matcher mStr = STRING_CLAIM.matcher(payloadJson);
        while (mStr.find()) {
            String key = mStr.group(1);
            String val = mStr.group(2);
            switch (key) {
                case "sub" -> dni = val;
                case "cargo" -> cargo = val;
                case "correo" -> correo = val;
                default -> { }
            }
        }

        Matcher mExp = LONG_CLAIM.matcher(payloadJson);
        long exp = mExp.find() ? Long.parseLong(mExp.group(1)) : 0L;

        if (dni == null || cargo == null || exp <= Instant.now().getEpochSecond()) {
            throw new UnauthorizedException("Tu sesión ha expirado. Vuelve a iniciar sesión.");
        }

        return new TokenClaims(dni, cargo, correo, exp);
    }

    private String firmar(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Error firmando token JWT", ex);
        }
    }

    private String escapar(String s) {
        return s == null ? "" : s.replace("\\", "").replace("\"", "");
    }
}
