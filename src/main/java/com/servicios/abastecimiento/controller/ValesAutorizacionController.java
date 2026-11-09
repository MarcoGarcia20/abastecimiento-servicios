
package com.servicios.abastecimiento.controller;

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
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vales")
@Validated
@Tag(
        name = "Autorización de Vales",
        description = "Servicio REST para autorizar "
                + "vales de combustible emitidos"
)
public class ValesAutorizacionController {

    private final ValesAutorizacionService autorizacionService;

    public ValesAutorizacionController(
            ValesAutorizacionService autorizacionService) {

        this.autorizacionService = autorizacionService;
    }

    /**
     * Autoriza un vale mediante un cuerpo JSON.
     */
    @Operation(
            summary = "Autorizar un vale de combustible",
            description = "Cambia el estado del vale "
                    + "de 0 (EMITIDO) a 1 (AUTORIZADO)."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Vale autorizado correctamente"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "El vale no cumple las reglas de autorización"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "El vale no existe"
            )
    })
    @PutMapping("/autorizar")
    public ResponseEntity<AutorizarValeResponse> autorizarVale(
            @Valid @RequestBody AutorizarValeRequest request) {

        AutorizarValeResponse response =
                autorizacionService.autorizarVale(request);

        return ResponseEntity.ok(response);
    }

    /**
     * Autoriza un vale directamente por su código.
     */
    @Operation(
            summary = "Autorizar vale por código",
            description = "Autoriza un vale utilizando "
                    + "su código en la URL."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Vale autorizado correctamente"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "El vale no está en estado EMITIDO"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Vale no encontrado"
            )
    })
    @PutMapping("/{codigoVale}/autorizar")
    public ResponseEntity<AutorizarValeResponse> autorizarPorCodigo(

            @Parameter(
                    description = "Código del vale",
                    example = "2026110002"
            )
            @PathVariable
            @Size(max = 10)
            String codigoVale) {

        AutorizarValeRequest request =
                new AutorizarValeRequest(codigoVale);

        AutorizarValeResponse response =
                autorizacionService.autorizarVale(request);

        return ResponseEntity.ok(response);
    }
}
