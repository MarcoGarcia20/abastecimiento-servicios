package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.service.InteligenciaService;
import com.servicios.abastecimiento.service.JwtTokenService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inteligencia")
@Tag(
        name = "Inteligencia Operativa y Antifraude",
        description = "Motor de alertas antifraude, rendimiento de flota km/gal, semáforo presupuestal y notificaciones"
)
public class InteligenciaController {

    private final InteligenciaService inteligenciaService;
    private final JwtTokenService jwtTokenService;

    public InteligenciaController(
            InteligenciaService inteligenciaService,
            JwtTokenService jwtTokenService) {
        this.inteligenciaService = inteligenciaService;
        this.jwtTokenService = jwtTokenService;
    }

    @Operation(summary = "Analizar alertas antifraude y anomalías en tiempo real")
    @GetMapping("/alertas")
    public ResponseEntity<Map<String, Object>> alertas() {
        return ResponseEntity.ok(inteligenciaService.analizarAlertasAntifraude());
    }

    @Operation(summary = "Consultar rendimiento real (km/gal) por unidad móvil")
    @GetMapping("/rendimiento-flota")
    public ResponseEntity<List<Map<String, Object>>> rendimientoFlota() {
        return ResponseEntity.ok(inteligenciaService.consultarRendimientoFlota());
    }

    @Operation(summary = "Consultar semáforo presupuestal por centro de costo")
    @GetMapping("/presupuestos")
    public ResponseEntity<List<Map<String, Object>>> presupuestos(
            @RequestParam(required = false) Integer anio,
            @RequestParam(required = false) Integer mes) {
        return ResponseEntity.ok(inteligenciaService.consultarPresupuestos(anio, mes));
    }

    @Operation(summary = "Obtener notificaciones operativas en tiempo real según el rol")
    @GetMapping("/notificaciones")
    public ResponseEntity<Map<String, Object>> notificaciones(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader) {
        String rol = "ADMIN";
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            try {
                rol = jwtTokenService.validarToken(authHeader.substring(7).trim()).cargo();
            } catch (Exception ignored) {
                rol = "CHOFER";
            }
        }
        return ResponseEntity.ok(inteligenciaService.obtenerNotificaciones(rol));
    }

    @Operation(summary = "Analítica avanzada: ahorro por contratos, gasto por grifo y top unidades")
    @GetMapping("/analitica-avanzada")
    public ResponseEntity<Map<String, Object>> analiticaAvanzada(
            @RequestParam int anio,
            @RequestParam(required = false) Integer mes) {
        return ResponseEntity.ok(inteligenciaService.consultarAnaliticaAvanzada(anio, mes));
    }
}
