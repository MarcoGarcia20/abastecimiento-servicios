package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.model.AuditoriaSistema;
import com.servicios.abastecimiento.model.CentroCosto;
import com.servicios.abastecimiento.model.LogisUnidadMaquinaria;
import com.servicios.abastecimiento.model.Proveedor;
import com.servicios.abastecimiento.service.AdminService;
import com.servicios.abastecimiento.service.JwtTokenService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@Tag(
        name = "Administración del Sistema (Rol ADMIN)",
        description = "Gestión de usuarios, roles, grifos en mapa, unidades móviles, presupuestos y auditoría"
)
public class AdminController {

    private final AdminService adminService;
    private final JwtTokenService jwtTokenService;

    public AdminController(AdminService adminService, JwtTokenService jwtTokenService) {
        this.adminService = adminService;
        this.jwtTokenService = jwtTokenService;
    }

    @Operation(summary = "Listar todas las cuentas del sistema y sus cargos")
    @GetMapping("/usuarios")
    public ResponseEntity<List<Map<String, Object>>> listarUsuarios() {
        return ResponseEntity.ok(adminService.listarUsuarios());
    }

    @Operation(summary = "Editar información general de un usuario (nombres, correo, rol, centro de costo)")
    @PutMapping("/usuarios/{dni}")
    public ResponseEntity<Map<String, Object>> editarUsuario(
            @PathVariable String dni,
            @RequestBody Map<String, String> body,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        return ResponseEntity.ok(adminService.actualizarUsuario(dni, body, extraerDni(auth)));
    }

    @Operation(summary = "Cambiar el rol de un usuario")
    @PutMapping("/usuarios/{dni}/rol")
    public ResponseEntity<Map<String, Object>> cambiarRol(
            @PathVariable String dni,
            @RequestBody Map<String, String> body,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        return ResponseEntity.ok(adminService.cambiarRolUsuario(dni, body.get("codCargo"), extraerDni(auth)));
    }

    @Operation(summary = "Activar o desactivar una cuenta de usuario")
    @PutMapping("/usuarios/{dni}/estado")
    public ResponseEntity<Map<String, Object>> cambiarEstado(
            @PathVariable String dni,
            @RequestBody Map<String, Boolean> body,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        boolean activo = Boolean.TRUE.equals(body.get("activo"));
        return ResponseEntity.ok(adminService.cambiarEstadoUsuario(dni, activo, extraerDni(auth)));
    }

    @Operation(summary = "Restablecer la contraseña de un usuario")
    @PutMapping("/usuarios/{dni}/password")
    public ResponseEntity<Map<String, Object>> restablecerPassword(
            @PathVariable String dni,
            @RequestBody Map<String, String> body,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        return ResponseEntity.ok(adminService.restablecerPassword(dni, body.get("password"), extraerDni(auth)));
    }

    @Operation(summary = "Registrar o actualizar un grifo con ubicación GPS en el mapa")
    @PostMapping("/proveedores")
    public ResponseEntity<Proveedor> guardarProveedor(
            @RequestBody Map<String, Object> body,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        return ResponseEntity.ok(adminService.guardarProveedor(body, extraerDni(auth)));
    }

    @Operation(summary = "Registrar una nueva unidad móvil en la flota")
    @PostMapping("/unidades")
    public ResponseEntity<LogisUnidadMaquinaria> crearUnidad(
            @RequestBody Map<String, Object> body,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        return ResponseEntity.ok(adminService.crearUnidadMovil(body, extraerDni(auth)));
    }

    @Operation(summary = "Actualizar presupuesto mensual de un Centro de Costo")
    @PutMapping("/centros-costo/{codigo}/presupuesto")
    public ResponseEntity<CentroCosto> actualizarPresupuesto(
            @PathVariable String codigo,
            @RequestBody Map<String, Object> body,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String auth) {
        BigDecimal monto = body.get("presupuestoMensual") != null
                ? new BigDecimal(body.get("presupuestoMensual").toString())
                : null;
        return ResponseEntity.ok(adminService.actualizarPresupuesto(codigo, monto, extraerDni(auth)));
    }

    @Operation(summary = "Consultar bitácora inmutable de auditoría")
    @GetMapping("/auditoria")
    public ResponseEntity<List<AuditoriaSistema>> listarAuditoria() {
        return ResponseEntity.ok(adminService.listarAuditoria());
    }

    private String extraerDni(String authHeader) {
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            try {
                return jwtTokenService.validarToken(authHeader.substring(7).trim()).dni();
            } catch (Exception ignored) {
                return "40000001";
            }
        }
        return "40000001";
    }
}
