package com.servicios.abastecimiento.config;

import com.servicios.abastecimiento.exception.ForbiddenException;
import com.servicios.abastecimiento.exception.UnauthorizedException;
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
 * - Si el usuario tiene rol ADMIN, tiene acceso completo a todos los módulos.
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

        String uri = request.getRequestURI();
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        boolean requiereTokenEstricto = uri != null
                && (uri.startsWith("/api/admin") || uri.startsWith("/api/chat"));

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            if (requiereTokenEstricto) {
                throw new UnauthorizedException("Se requiere iniciar sesión para acceder a este recurso.");
            }
            // Modo compatible para pruebas directas desde Postman en endpoints operativos
            return true;
        }

        String token = authHeader.substring(7).trim();
        JwtTokenService.TokenClaims claims = jwtTokenService.validarToken(token);
        String cargo = claims.cargo() != null ? claims.cargo().toUpperCase() : "";

        // El Administrador del Sistema tiene acceso total a todos los módulos
        if ("ADMIN".equals(cargo)) {
            return true;
        }

        String method = request.getMethod().toUpperCase();

        Set<String> allowedRoles = rolesPermitidos(method, uri);
        if (allowedRoles != null && !allowedRoles.contains(cargo)) {
            throw new ForbiddenException("Usted no tiene permiso para esta operación.");
        }

        return true;
    }

    private Set<String> rolesPermitidos(String method, String uri) {
        if (uri.startsWith("/api/admin")) {
            return Set.of("ADMIN");
        }
        if (uri.startsWith("/api/inteligencia/notificaciones")) {
            return null; // Disponible para cualquier usuario autenticado
        }
        if (uri.startsWith("/api/inteligencia/presupuestos")
                || uri.startsWith("/api/inteligencia/alertas")
                || uri.startsWith("/api/inteligencia/rendimiento-flota")
                || uri.startsWith("/api/inteligencia/analitica-avanzada")) {
            return Set.of("ADMIN", "JEFE", "CONTADOR");
        }
        if ("POST".equals(method) && uri.equals("/api/vales/registrar")) {
            return Set.of("ADMIN", "CHOFER");
        }
        if ("PUT".equals(method) && (uri.equals("/api/vales/autorizar")
                || uri.equals("/api/vales/autorizar-lote")
                || uri.endsWith("/autorizar"))) {
            return Set.of("ADMIN", "JEFE");
        }
        if ("PUT".equals(method) && uri.equals("/api/vales/registrar-atencion")) {
            return Set.of("ADMIN", "OPERADOR");
        }
        if (("PUT".equals(method) || "DELETE".equals(method))
                && (uri.equals("/api/vales/asociar-factura") || uri.contains("/factura"))) {
            return Set.of("ADMIN", "CONTADOR");
        }
        if ("PUT".equals(method) && uri.equals("/api/vales/anular")) {
            return Set.of("ADMIN", "JEFE");
        }
        if ("GET".equals(method) && (uri.startsWith("/api/vales/consultas/gastos")
                || uri.startsWith("/api/vales/consultas/reporte-ejecutivo-pdf"))) {
            return Set.of("ADMIN", "JEFE", "CONTADOR");
        }
        return null;
    }
}
