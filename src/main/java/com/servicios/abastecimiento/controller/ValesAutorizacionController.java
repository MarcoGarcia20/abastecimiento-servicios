package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.dto.AutorizarLoteRequest;
import com.servicios.abastecimiento.dto.AutorizarLoteResponse;
import com.servicios.abastecimiento.dto.AutorizarValeRequest;
import com.servicios.abastecimiento.dto.AutorizarValeResponse;
import com.servicios.abastecimiento.service.ValesAutorizacionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vales")
@Validated
@Tag(
        name = "Autorización de Vales",
        description = "Servicio REST para que un Jefe autorice vales de combustible emitidos por un Chofer"
)
public class ValesAutorizacionController {

    private final ValesAutorizacionService autorizacionService;

    public ValesAutorizacionController(
            ValesAutorizacionService autorizacionService) {

        this.autorizacionService = autorizacionService;
    }

    @Operation(
            summary = "Autorizar un vale de combustible (requiere cargo JEFE)",
            description = "Cambia el estado del vale de 0 (EMITIDO) a 1 (AUTORIZADO). Valida que quien autoriza tenga cargo JEFE y no sea el mismo emisor."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Vale autorizado correctamente"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "El vale o el autorizador no cumple las reglas de autorización"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "El vale o el trabajador autorizador no existe"
            )
    })
    @PutMapping("/autorizar")
    public ResponseEntity<AutorizarValeResponse> autorizarVale(
            @Valid @RequestBody AutorizarValeRequest request) {

        AutorizarValeResponse response =
                autorizacionService.autorizarVale(request);

        return ResponseEntity.ok(response);
    }

    @Operation(
            summary = "Autorizar vale por código en la URL",
            description = "Autoriza un vale utilizando su código en la URL y el DNI del Jefe autorizador."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Vale autorizado correctamente"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "El vale no está en estado EMITIDO o el autorizador no es JEFE"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Vale o jefe no encontrado"
            )
    })
    @PutMapping("/{codigoVale}/autorizar")
    public ResponseEntity<AutorizarValeResponse> autorizarPorCodigo(

            @Parameter(
                    description = "Código del vale",
                    example = "2026110001"
            )
            @PathVariable
            @Size(max = 10)
            String codigoVale,

            @Parameter(
                    description = "DNI del Jefe que autoriza el vale",
                    example = "40112233"
            )
            @RequestParam
            String dniAutorizador) {

        AutorizarValeRequest request =
                new AutorizarValeRequest(codigoVale, dniAutorizador);

        AutorizarValeResponse response =
                autorizacionService.autorizarVale(request);

        return ResponseEntity.ok(response);
    }

    @Operation(
            summary = "Autorizar múltiples vales emitidos en lote",
            description = "Aprueba en una sola transacción varios vales en estado 0 (EMITIDO), aplicando opcionalmente la firma digital."
    )
    @PutMapping("/autorizar-lote")
    public ResponseEntity<AutorizarLoteResponse> autorizarLote(
            @Valid @RequestBody AutorizarLoteRequest request) {
        return ResponseEntity.ok(autorizacionService.autorizarLote(request));
    }
}
