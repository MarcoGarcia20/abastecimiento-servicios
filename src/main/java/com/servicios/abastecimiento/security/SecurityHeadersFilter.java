package com.servicios.abastecimiento.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Filtro HTTP de endurecimiento de seguridad (OWASP Best Practices):
 * aplica cabeceras defensivas contra XSS, Clickjacking, MIME-sniffing y caché indebida.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class SecurityHeadersFilter extends OncePerRequestFilter {

    private static final String CSP_POLICY =
            "default-src 'self'; "
                    + "script-src 'self' 'unsafe-inline'; "
                    + "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
                    + "font-src 'self' https://fonts.gstatic.com data:; "
                    + "img-src 'self' data: blob: https://tile.openstreetmap.org https://*.tile.openstreetmap.org https://*.openstreetmap.org; "
                    + "media-src 'self' data: blob:; "
                    + "connect-src 'self' ws: wss:; "
                    + "frame-src 'self' blob:; "
                    + "child-src 'self' blob:; "
                    + "worker-src 'self' blob:; "
                    + "frame-ancestors 'self'; "
                    + "object-src 'self' blob:; "
                    + "base-uri 'self'; "
                    + "form-action 'self'";

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("X-Frame-Options", "SAMEORIGIN");
        response.setHeader("X-XSS-Protection", "0");
        response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
        response.setHeader("Permissions-Policy", "geolocation=(self), camera=(self), microphone=(self)");

        String uri = request.getRequestURI();
        // No romper Swagger UI inline scripts si se consulta /swagger-ui
        if (uri == null || !uri.startsWith("/swagger-ui")) {
            response.setHeader("Content-Security-Policy", CSP_POLICY);
        }

        // HSTS activo cuando se sirve sobre HTTPS (ej. Render)
        String forwardedProto = request.getHeader("X-Forwarded-Proto");
        if (request.isSecure() || "https".equalsIgnoreCase(forwardedProto)) {
            response.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
        }

        // Evitar que proxies o navegadores almacenen en caché respuestas sensibles
        if (uri != null && (uri.startsWith("/api/auth") || uri.startsWith("/api/admin") || uri.startsWith("/api/chat"))) {
            response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
            response.setHeader("Pragma", "no-cache");
        }

        filterChain.doFilter(request, response);
    }
}
