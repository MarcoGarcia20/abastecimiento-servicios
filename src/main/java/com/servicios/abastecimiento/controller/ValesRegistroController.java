
package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.dto.RegistroValeRequest;
import com.servicios.abastecimiento.dto.RegistroValeResponse;
import com.servicios.abastecimiento.service.ValesRegistroService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vales")
@Tag(
        name = "Registro de Vales",
        description = "Servicio para emitir nuevos "
                + "vales de combustible"
)
public class ValesRegistroController {

    private final ValesRegistroService registroService;

    public ValesRegistroController(
            ValesRegistroService registroService) {

        this.registroService = registroService;
    }

    @Operation(
            summary = "Registrar un vale de combustible",
            description = "Registra un nuevo vale con "
                    + "código autogenerado y estado 0 (EMITIDO)."
    )
    @PostMapping("/registrar")
    public ResponseEntity<RegistroValeResponse> registrarVale(
            @Valid @RequestBody RegistroValeRequest request) {

        RegistroValeResponse response =
                registroService.registrarVale(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }
}
