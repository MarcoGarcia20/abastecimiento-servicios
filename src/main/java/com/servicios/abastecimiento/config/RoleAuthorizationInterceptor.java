package com.servicios.abastecimiento.config;

import com.servicios.abastecimiento.exception.ForbiddenException;
import com.servicios.abastecimiento.service.JwtTokenService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Set;

/**
 * Control de permisos por rol en el backend.
 *
 * - Si la petición incluye `Authorization: Bearer <token>` (como la app web React),
 *   verifica la firma del token y exige que el rol tenga permiso sobre el módulo.
 * - Si no incluye encabezado Authorization (ej. pruebas rápidas directas en Postman),
 *   permite continuar para mantener compatibilidad sin fricción.
 */
@Component
public class RoleAuthorizationInterceptor implements HandlerInterceptor {

    private final JwtTokenService jwtTokenService;

    public RoleAuthorizationInterceptor(JwtTokenService jwtTokenService) {
        this.jwtTokenService = jwtTokenService;
    }

    @Override
    public boolean preHandle(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler) {

        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            // Modo compatible para pruebas directas desde Postman sin token
            return true;
        }

        String token = authHeader.substring(7).trim();
        JwtTokenService.TokenClaims claims = jwtTokenService.validarToken(token);
        String cargo = claims.cargo() != null ? claims.cargo().toUpperCase() : "";

        String uri = request.getRequestURI();
        String method = request.getMethod().toUpperCase();

        Set<String> allowedRoles = rolesPermitidos(method, uri);
        if (allowedRoles != null && !allowedRoles.contains(cargo)) {
            throw new ForbiddenException("Usted no tiene permiso para esta operación.");
        }

        return true;
    }

    private Set<String> rolesPermitidos(String method, String uri) {
        if ("POST".equals(method) && uri.equals("/api/vales/registrar")) {
            return Set.of("CHOFER");
        }
        if ("PUT".equals(method) && (uri.equals("/api/vales/autorizar") || uri.endsWith("/autorizar"))) {
            return Set.of("JEFE");
        }
        if ("PUT".equals(method) && uri.equals("/api/vales/registrar-atencion")) {
            return Set.of("OPERADOR");
        }
        if (("PUT".equals(method) || "DELETE".equals(method))
                && (uri.equals("/api/vales/asociar-factura") || uri.contains("/factura"))) {
            return Set.of("CONTADOR");
        }
        if ("PUT".equals(method) && uri.equals("/api/vales/anular")) {
            return Set.of("JEFE");
        }
        if ("GET".equals(method) && uri.startsWith("/api/vales/consultas/gastos")) {
            return Set.of("JEFE", "CONTADOR");
        }
        return null;
    }
}
