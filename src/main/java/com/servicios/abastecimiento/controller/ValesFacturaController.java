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
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Vales y Facturación", description = "Servicio para la asociación, liquidación y control contable de facturas comerciales con vales de combustible atendidos")
@RestController
@RequestMapping("/api/vales")
public class ValesFacturaController {

    private final ValesFacturaService valesFacturaService;

    public ValesFacturaController(ValesFacturaService valesFacturaService) {
        this.valesFacturaService = valesFacturaService;
    }

    @Operation(summary = "Asociar una factura comercial a uno o varios vales consumidos (Por lote / Masivo)",
            description = "Vincula el código de factura a los vales indicados. Valida que los vales existan, estén en estado 3 (Usado/Atendido), no tengan factura previa y pertenezcan al mismo proveedor.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Factura asociada exitosamente a los vales"),
            @ApiResponse(responseCode = "400", description = "Regla de negocio violada (ej. vale no está en estado 3, ya tiene factura o proveedor no coincide)"),
            @ApiResponse(responseCode = "404", description = "Uno o más vales especificados no existen")
    })
    @PutMapping("/asociar-factura")
    public ResponseEntity<AsociarFacturaResponse> asociarFactura(
            @Valid @RequestBody AsociarFacturaRequest request) {
        AsociarFacturaResponse response = valesFacturaService.asociarFactura(request);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Asociar factura a un único vale por ruta",
            description = "Permite vincular directamente un código de factura a un vale específico mediante variables de ruta.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Factura asociada exitosamente al vale"),
            @ApiResponse(responseCode = "400", description = "El vale no está en estado consumido o ya tiene factura asignada"),
            @ApiResponse(responseCode = "404", description = "Vale no encontrado")
    })
    @PutMapping("/{codigoVale}/factura/{codigoFactura}")
    public ResponseEntity<AsociarFacturaResponse> asociarFacturaIndividual(
            @Parameter(description = "Código del vale a liquidar", example = "2026110003")
            @PathVariable String codigoVale,
            @Parameter(description = "Número entero de la factura comercial", example = "1054")
            @PathVariable Integer codigoFactura) {
        AsociarFacturaResponse response = valesFacturaService.asociarFacturaIndividual(codigoVale, codigoFactura);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Desasociar factura de un vale",
            description = "Desvincula la factura asignada previamente a un vale (coloca codigo_factura = NULL).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Factura desvinculada exitosamente"),
            @ApiResponse(responseCode = "400", description = "El vale no tenía ninguna factura asignada"),
            @ApiResponse(responseCode = "404", description = "Vale no encontrado")
    })
    @DeleteMapping("/{codigoVale}/factura")
    public ResponseEntity<LogisVales> desasociarFactura(
            @Parameter(description = "Código del vale a desasociar", example = "2026110003")
            @PathVariable String codigoVale) {
        LogisVales valeActualizado = valesFacturaService.desasociarFactura(codigoVale);
        return ResponseEntity.ok(valeActualizado);
    }

    @Operation(summary = "Consultar todos los vales asociados a una factura específica",
            description = "Devuelve el listado de todos los vales de combustible cubiertos por un número de factura determinado.")
    @ApiResponse(responseCode = "200", description = "Lista de vales asociados a la factura")
    @GetMapping("/factura/{codigoFactura}")
    public ResponseEntity<List<LogisVales>> listarPorFactura(
            @Parameter(description = "Número de factura comercial", example = "1054")
            @PathVariable Integer codigoFactura) {
        List<LogisVales> vales = valesFacturaService.listarPorFactura(codigoFactura);
        return ResponseEntity.ok(vales);
    }

    @Operation(summary = "Listar vales consumidos pendientes de asociar a factura",
            description = "Devuelve todos los vales que ya fueron atendidos en el grifo (estado = 3) y que aún no tienen código de factura asignado.")
    @ApiResponse(responseCode = "200", description = "Lista de vales listos para facturación")
    @GetMapping("/pendientes-factura")
    public ResponseEntity<List<LogisVales>> listarPendientes() {
        List<LogisVales> vales = valesFacturaService.listarPendientesDeFacturar();
        return ResponseEntity.ok(vales);
    }

    @Operation(summary = "Listar todos los vales registrados",
            description = "Devuelve la totalidad de los vales existentes sin importar su estado.")
    @ApiResponse(responseCode = "200", description = "Catálogo general de vales")
    @GetMapping
    public ResponseEntity<List<LogisVales>> listarTodos() {
        List<LogisVales> vales = valesFacturaService.listarTodos();
        return ResponseEntity.ok(vales);
    }

    @Operation(summary = "Obtener detalle completo de un vale por su código",
            description = "Consulta la información de un vale específico mediante su clave primaria de 10 caracteres.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Vale encontrado"),
            @ApiResponse(responseCode = "404", description = "Vale no encontrado")
    })
    @GetMapping("/{codigoVale}")
    public ResponseEntity<LogisVales> obtenerPorCodigo(
            @Parameter(description = "Código del vale (10 caracteres)", example = "2026110003")
            @PathVariable String codigoVale) {
        LogisVales vale = valesFacturaService.obtenerPorCodigo(codigoVale);
        return ResponseEntity.ok(vale);
    }
}
