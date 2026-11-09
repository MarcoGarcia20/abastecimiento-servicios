
package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.dto.AnularValeRequest;
import com.servicios.abastecimiento.dto.AnularValeResponse;
import com.servicios.abastecimiento.service.ValesAnulacionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vales")
@Tag(
    name = "Anulación de Vales",
    description = "Servicio REST para anular "
            + "vales de combustible no consumidos"
)
public class ValesAnulacionController {

    private final ValesAnulacionService anulacionService;

    public ValesAnulacionController(
            ValesAnulacionService anulacionService) {

        this.anulacionService = anulacionService;
    }

    /**
     * Anula un vale emitido o autorizado.
     */
    @Operation(
        summary = "Anular un vale de combustible",
        description = "Cambia el estado del vale a "
                + "4 (ANULADO), registrando el motivo "
                + "y la fecha de anulación. "
                + "Solo permite anular vales "
                + "en estado 0 o 1, sin consumo ni factura."
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Vale anulado correctamente"
        ),
        @ApiResponse(
            responseCode = "400",
            description = "El vale no cumple las reglas de anulación"
        ),
        @ApiResponse(
            responseCode = "404",
            description = "Vale no encontrado"
        )
    })
    @PutMapping("/anular")
    public ResponseEntity<AnularValeResponse> anularVale(
            @Valid @RequestBody AnularValeRequest request) {

        AnularValeResponse response =
                anulacionService.anularVale(request);

        return ResponseEntity.ok(response);
    }
}
