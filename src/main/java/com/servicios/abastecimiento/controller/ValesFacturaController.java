
package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.dto.AsociarFacturaRequest;
import com.servicios.abastecimiento.dto.AsociarFacturaResponse;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.service.ValesFacturaService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(
        name = "Vales y Facturación",
        description = "Servicio REST para asociar, consultar "
                + "y desasociar facturas comerciales de vales "
                + "de combustible utilizados"
)
@Validated
@RestController
@RequestMapping("/api/vales")
public class ValesFacturaController {

    private final ValesFacturaService valesFacturaService;

    public ValesFacturaController(
            ValesFacturaService valesFacturaService) {

        this.valesFacturaService = valesFacturaService;
    }

    /**
     * Asocia una factura comercial a varios vales.
     */
    @Operation(
            summary = "Asociar factura a varios vales",
            description = "Asocia una factura comercial a uno "
                    + "o varios vales utilizados. "
                    + "Los vales deben estar en estado 3, "
                    + "sin factura previa y pertenecer "
                    + "al mismo proveedor."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Factura asociada correctamente"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Datos inválidos o regla de negocio incumplida"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Uno o más vales no fueron encontrados"
            )
    })
    @PutMapping("/asociar-factura")
    public ResponseEntity<AsociarFacturaResponse> asociarFactura(
            @Valid @RequestBody AsociarFacturaRequest request) {

        AsociarFacturaResponse response =
                valesFacturaService.asociarFactura(request);

        return ResponseEntity.ok(response);
    }

    /**
     * Asocia una factura comercial a un único vale.
     */
    @Operation(
            summary = "Asociar factura a un vale",
            description = "Asocia un número de factura "
                    + "a un vale de combustible específico."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Factura asociada correctamente"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "El vale no cumple las condiciones"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Vale no encontrado"
            )
    })
    @PutMapping("/{codigoVale}/factura/{codigoFactura}")
    public ResponseEntity<AsociarFacturaResponse>
            asociarFacturaIndividual(

            @Parameter(
                    description = "Código del vale",
                    example = "2026110003"
            )
            @PathVariable
            @Size(max = 10)
            String codigoVale,

            @Parameter(
                    description = "Número de factura",
                    example = "1054"
            )
            @PathVariable
            @Positive
            Integer codigoFactura) {

        AsociarFacturaResponse response =
                valesFacturaService.asociarFacturaIndividual(
                        codigoVale,
                        codigoFactura
                );

        return ResponseEntity.ok(response);
    }

    /**
     * Desasocia una factura de un vale.
     */
    @Operation(
            summary = "Desasociar factura",
            description = "Retira la asociación de una factura "
                    + "existente sin eliminar el vale."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Factura desasociada correctamente"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "El vale no tiene una factura asociada"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Vale no encontrado"
            )
    })
    @DeleteMapping("/{codigoVale}/factura")
    public ResponseEntity<LogisVales> desasociarFactura(

            @Parameter(
                    description = "Código del vale",
                    example = "2026110003"
            )
            @PathVariable
            @Size(max = 10)
            String codigoVale) {

        LogisVales valeActualizado =
                valesFacturaService.desasociarFactura(codigoVale);

        return ResponseEntity.ok(valeActualizado);
    }

    /**
     * Consulta los vales de una factura.
     */
    @Operation(
            summary = "Consultar vales por factura",
            description = "Obtiene todos los vales asociados "
                    + "a un código de factura."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Consulta realizada correctamente"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Código de factura inválido"
            )
    })
    @GetMapping("/factura/{codigoFactura}")
    public ResponseEntity<List<LogisVales>> listarPorFactura(

            @Parameter(
                    description = "Código de factura",
                    example = "1054"
            )
            @PathVariable
            @Positive
            Integer codigoFactura) {

        List<LogisVales> vales =
                valesFacturaService.listarPorFactura(codigoFactura);

        return ResponseEntity.ok(vales);
    }

    /**
     * Lista vales usados que todavía no tienen factura.
     */
    @Operation(
            summary = "Listar vales pendientes de facturación",
            description = "Consulta los vales activos "
                    + "en estado 3 y sin factura asociada."
    )
    @ApiResponse(
            responseCode = "200",
            description = "Consulta realizada correctamente"
    )
    @GetMapping("/pendientes-factura")
    public ResponseEntity<List<LogisVales>> listarPendientes() {

        List<LogisVales> vales =
                valesFacturaService.listarPendientesDeFacturar();

        return ResponseEntity.ok(vales);
    }

    /**
     * Lista todos los vales registrados.
     */
    @Operation(
            summary = "Listar todos los vales",
            description = "Obtiene todos los vales registrados "
                    + "sin importar su estado."
    )
    @ApiResponse(
            responseCode = "200",
            description = "Lista obtenida correctamente"
    )
    @GetMapping
    public ResponseEntity<List<LogisVales>> listarTodos() {

        List<LogisVales> vales =
                valesFacturaService.listarTodos();

        return ResponseEntity.ok(vales);
    }

    /**
     * Consulta un vale mediante su código.
     */
    @Operation(
            summary = "Consultar vale por código",
            description = "Obtiene el detalle completo "
                    + "de un vale de combustible."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "Vale encontrado"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "Vale no encontrado"
            )
    })
    @GetMapping("/{codigoVale}")
    public ResponseEntity<LogisVales> obtenerPorCodigo(

            @Parameter(
                    description = "Código del vale",
                    example = "2026110003"
            )
            @PathVariable
            @Size(max = 10)
            String codigoVale) {

        LogisVales vale =
                valesFacturaService.obtenerPorCodigo(codigoVale);

        return ResponseEntity.ok(vale);
    }
}
