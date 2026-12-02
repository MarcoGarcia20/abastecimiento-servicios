package com.servicios.abastecimiento.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

/**
 * Limitador de frecuencia por ventana deslizante (Rate Limiting)
 * para mitigar ataques de fuerza bruta en login, spam en chat y enumeración pública.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 1)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;
    private static final int MAX_AUTH_PER_MIN = 20;
    private static final int MAX_CHAT_PER_MIN = 45;
    private static final int MAX_PUBLIC_PER_MIN = 60;

    private final Map<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String method = request.getMethod();
        if ("OPTIONS".equalsIgnoreCase(method)) {
            filterChain.doFilter(request, response);
            return;
        }

        String uri = request.getRequestURI();
        if (uri == null) {
            filterChain.doFilter(request, response);
            return;
        }

        String zone = null;
        int limit = 0;

        if (uri.startsWith("/api/auth/login")
                || uri.startsWith("/api/auth/registro")
                || uri.startsWith("/api/auth/password")) {
            zone = "auth";
            limit = MAX_AUTH_PER_MIN;
        } else if (uri.startsWith("/api/chat") && "POST".equalsIgnoreCase(method)) {
            zone = "chat";
            limit = MAX_CHAT_PER_MIN;
        } else if (uri.startsWith("/api/public/")) {
            zone = "public";
            limit = MAX_PUBLIC_PER_MIN;
        }

        if (zone != null) {
            String ip = extraerIpCliente(request);
            String key = zone + ":" + ip;
            if (!permitir(key, limit)) {
                response.setStatus(429);
                response.setHeader("Retry-After", "60");
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                response.getWriter().write(
                        "{\"status\":429,\"error\":\"Too Many Requests\","
                                + "\"mensaje\":\"Demasiadas solicitudes en poco tiempo. Espere un momento antes de reintentar.\"}"
                );
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private boolean permitir(String key, int limit) {
        long now = System.currentTimeMillis();
        long cutoff = now - WINDOW_MS;

        // Evitar crecimiento indefinido de memoria en ataques distribuidos
        if (buckets.size() > 5000) {
            buckets.clear();
        }

        Deque<Long> timestamps = buckets.computeIfAbsent(key, k -> new ConcurrentLinkedDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() < cutoff) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= limit) {
                return false;
            }
            timestamps.addLast(now);
            return true;
        }
    }

    private String extraerIpCliente(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            int comma = xff.indexOf(',');
            return (comma > 0 ? xff.substring(0, comma) : xff).trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }
}
