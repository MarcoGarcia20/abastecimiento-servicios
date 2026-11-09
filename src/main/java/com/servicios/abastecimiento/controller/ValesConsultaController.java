
package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.dto.GastoConsultaResponse;
import com.servicios.abastecimiento.service.ValesConsultaService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/vales/consultas/gastos")
@Validated
@Tag(
        name = "Consultas de Gastos",
        description = "Servicio de consulta de gastos "
                + "de combustible por año, mes y suministro"
)
public class ValesConsultaController {

    private final ValesConsultaService consultaService;

    public ValesConsultaController(
            ValesConsultaService consultaService) {

        this.consultaService = consultaService;
    }

    /**
     * Consulta gastos totales de un año.
     *
     * Ejemplo:
     * GET /api/vales/consultas/gastos/anual/2026
     */
    @Operation(
            summary = "Consultar gastos anuales",
            description = "Obtiene los galones consumidos, "
                    + "el importe total y la cantidad "
                    + "de vales utilizados durante un año."
    )
    @ApiResponse(
            responseCode = "200",
            description = "Consulta anual realizada correctamente"
    )
    @GetMapping("/anual/{anio}")
    public ResponseEntity<GastoConsultaResponse>
            consultarGastosAnuales(

            @Parameter(
                    description = "Año de consulta",
                    example = "2026"
            )
            @PathVariable
            @Min(2000)
            @Max(2100)
            Integer anio) {

        GastoConsultaResponse resultado =
                consultaService.consultarGastosAnuales(anio);

        return ResponseEntity.ok(resultado);
    }

    /**
     * Consulta gastos agrupados por mes.
     *
     * Ejemplo:
     * GET /api/vales/consultas/gastos/mensual/2026
     */
    @Operation(
            summary = "Consultar gastos mensuales",
            description = "Devuelve los gastos de combustible "
                    + "agrupados por mes del año seleccionado."
    )
    @ApiResponse(
            responseCode = "200",
            description = "Consulta mensual realizada correctamente"
    )
    @GetMapping("/mensual/{anio}")
    public ResponseEntity<List<GastoConsultaResponse>>
            consultarGastosMensuales(

            @Parameter(
                    description = "Año de consulta",
                    example = "2026"
            )
            @PathVariable
            @Min(2000)
            @Max(2100)
            Integer anio) {

        List<GastoConsultaResponse> resultados =
                consultaService.consultarGastosMensuales(anio);

        return ResponseEntity.ok(resultados);
    }

    /**
     * Consulta los gastos agrupados por suministro.
     *
     * El mes es opcional.
     *
     * Ejemplos:
     * /suministros/2026
     * /suministros/2026?mes=11
     */
    @Operation(
            summary = "Consultar gastos por suministro",
            description = "Consulta los gastos agrupados "
                    + "por suministro para un año completo "
                    + "o un mes específico."
    )
    @ApiResponse(
            responseCode = "200",
            description = "Consulta por suministro realizada correctamente"
    )
    @GetMapping("/suministros/{anio}")
    public ResponseEntity<List<GastoConsultaResponse>>
            consultarGastosPorSuministro(

            @Parameter(
                    description = "Año de consulta",
                    example = "2026"
            )
            @PathVariable
            @Min(2000)
            @Max(2100)
            Integer anio,

            @Parameter(
                    description = "Mes opcional, entre 1 y 12",
                    example = "11"
            )
            @RequestParam(required = false)
            @Min(1)
            @Max(12)
            Integer mes) {

        List<GastoConsultaResponse> resultados =
                consultaService.consultarGastosPorSuministro(
                        anio,
                        mes
                );

        return ResponseEntity.ok(resultados);
    }
}
