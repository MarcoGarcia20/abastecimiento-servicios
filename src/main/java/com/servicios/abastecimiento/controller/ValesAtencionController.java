
package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.dto.RegistrarAtencionRequest;
import com.servicios.abastecimiento.dto.RegistrarAtencionResponse;
import com.servicios.abastecimiento.service.ValesAtencionService;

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
    name = "Atención de Vales",
    description = "Servicio para registrar el consumo real "
            + "de combustible de un vale autorizado"
)
public class ValesAtencionController {

    private final ValesAtencionService atencionService;

    public ValesAtencionController(
            ValesAtencionService atencionService) {

        this.atencionService = atencionService;
    }

    @Operation(
        summary = "Registrar atención de vale",
        description = "Registra la cantidad real consumida, "
                + "precio real, importe y ticket. "
                + "Cambia el estado del vale de "
                + "1 (AUTORIZADO) a 3 (USADO)."
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Atención registrada correctamente"
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Vale no autorizado, ya atendido "
                    + "o datos de consumo inválidos"
        ),
        @ApiResponse(
            responseCode = "404",
            description = "Vale no encontrado"
        )
    })
    @PutMapping("/registrar-atencion")
    public ResponseEntity<RegistrarAtencionResponse>
            registrarAtencion(
            @Valid @RequestBody RegistrarAtencionRequest request) {

        RegistrarAtencionResponse response =
                atencionService.registrarAtencion(request);

        return ResponseEntity.ok(response);
    }
}
