package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.entity.ChatMensaje;
import com.servicios.abastecimiento.exception.UnauthorizedException;
import com.servicios.abastecimiento.service.ChatService;
import com.servicios.abastecimiento.service.JwtTokenService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Endpoints REST para el Chat Operativo Pro (1-a-1 y canales grupales):
 * historial, contactos, envío multimedia (texto, fotos, archivos, audio, GPS),
 * citas, borrado para mí / para todos y reacciones en vivo.
 */
@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;
    private final JwtTokenService jwtTokenService;

    public ChatController(ChatService chatService, JwtTokenService jwtTokenService) {
        this.chatService = chatService;
        this.jwtTokenService = jwtTokenService;
    }

    @GetMapping("/contactos")
    public ResponseEntity<List<Map<String, Object>>> listarContactos(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader) {
        JwtTokenService.TokenClaims claims = validarHeader(authHeader);
        return ResponseEntity.ok(chatService.listarContactos(claims.dni()));
    }

    @GetMapping("/mensajes")
    public ResponseEntity<Map<String, Object>> listarMensajes(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @RequestParam(defaultValue = "general") String canal) {
        JwtTokenService.TokenClaims claims = validarHeader(authHeader);
        return ResponseEntity.ok(chatService.obtenerHistorial(canal, claims.dni()));
    }

    @PostMapping("/mensajes")
    public ResponseEntity<ChatMensaje> enviarMensaje(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @RequestBody Map<String, Object> body) {
        JwtTokenService.TokenClaims claims = validarHeader(authHeader);
        ChatMensaje saved = chatService.guardarYDifundirAvanzado(
                claims.dni(),
                null,
                claims.cargo(),
                body != null ? body : Map.of()
        );
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/mensajes/{id}")
    public ResponseEntity<Map<String, Object>> eliminarMensaje(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @PathVariable Long id,
            @RequestParam(defaultValue = "PARA_MI") String modo) {
        JwtTokenService.TokenClaims claims = validarHeader(authHeader);
        return ResponseEntity.ok(chatService.eliminarMensaje(id, modo, claims.dni(), claims.cargo()));
    }

    @PutMapping("/mensajes/{id}/reaccion")
    public ResponseEntity<ChatMensaje> alternarReaccion(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        JwtTokenService.TokenClaims claims = validarHeader(authHeader);
        String emoji = body != null ? body.get("emoji") : null;
        return ResponseEntity.ok(chatService.alternarReaccion(id, emoji, claims.dni()));
    }

    private JwtTokenService.TokenClaims validarHeader(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new UnauthorizedException("Debe iniciar sesión para acceder al chat.");
        }
        return jwtTokenService.validarToken(authHeader.substring(7).trim());
    }
}
