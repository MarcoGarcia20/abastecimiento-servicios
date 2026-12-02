package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.dto.AuthLoginRequest;
import com.servicios.abastecimiento.dto.AuthRegisterRequest;
import com.servicios.abastecimiento.dto.AuthResponse;
import com.servicios.abastecimiento.dto.AuthUserResponse;
import com.servicios.abastecimiento.service.AuthService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@Tag(
        name = "Autenticación y Roles",
        description = "Inicio de sesión, registro de trabajadores y consulta de perfil activo"
)
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @Operation(summary = "Iniciar sesión con DNI o correo")
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AuthLoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @Operation(summary = "Registrar una nueva cuenta de trabajador")
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody AuthRegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @Operation(summary = "Consultar usuario autenticado y sus permisos")
    @GetMapping("/me")
    public ResponseEntity<AuthUserResponse> me(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        return ResponseEntity.ok(authService.obtenerPerfilActual(authorization));
    }

    @Operation(summary = "Consultar perfil editable del usuario conectado")
    @GetMapping("/perfil")
    public ResponseEntity<Map<String, Object>> perfil(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        return ResponseEntity.ok(authService.obtenerPerfilDetallado(authorization));
    }

    @Operation(summary = "Actualizar datos editables del propio perfil")
    @PutMapping("/perfil")
    public ResponseEntity<AuthUserResponse> actualizarPerfil(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(authService.actualizarPerfilPropio(authorization, body));
    }

    @Operation(summary = "Cambiar la contraseña del propio usuario")
    @PutMapping("/password")
    public ResponseEntity<Map<String, String>> cambiarPassword(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(authService.cambiarPasswordPropia(authorization, body));
    }
}
