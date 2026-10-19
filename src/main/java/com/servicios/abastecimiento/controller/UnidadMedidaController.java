package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.model.UnidadMedida;
import com.servicios.abastecimiento.service.UnidadMedidaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Unidades de Medida", description = "Endpoints para la gestión (CRUD) de unidades de medida para inventario y despacho")
@RestController
@RequestMapping("/api/unidades")
public class UnidadMedidaController {

    private final UnidadMedidaService unidadMedidaService;

    public UnidadMedidaController(UnidadMedidaService unidadMedidaService) {
        this.unidadMedidaService = unidadMedidaService;
    }

    @Operation(summary = "Listar todas las unidades de medida")
    @ApiResponse(responseCode = "200", description = "Listado obtenido correctamente")
    @GetMapping
    public List<UnidadMedida> listarTodos() {
        return unidadMedidaService.listarTodos();
    }

    @Operation(summary = "Obtener unidad de medida por ID")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Unidad de medida encontrada"),
            @ApiResponse(responseCode = "404", description = "Unidad de medida no encontrada")
    })
    @GetMapping("/{id}")
    public ResponseEntity<UnidadMedida> obtenerPorId(
            @Parameter(description = "ID de la unidad de medida", example = "1")
            @PathVariable Integer id) {
        return unidadMedidaService.obtenerPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Crear una nueva unidad de medida")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Unidad de medida creada exitosamente"),
            @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos")
    })
    @PostMapping
    public ResponseEntity<UnidadMedida> crear(
            @Valid @RequestBody UnidadMedida unidadMedida) {
        UnidadMedida nueva = unidadMedidaService.guardar(unidadMedida);
        return ResponseEntity.status(HttpStatus.CREATED).body(nueva);
    }

    @Operation(summary = "Actualizar unidad de medida existente por ID")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Unidad de medida actualizada exitosamente"),
            @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos"),
            @ApiResponse(responseCode = "404", description = "Unidad de medida no encontrada")
    })
    @PutMapping("/{id}")
    public ResponseEntity<UnidadMedida> actualizar(
            @Parameter(description = "ID de la unidad de medida a actualizar", example = "1")
            @PathVariable Integer id,
            @Valid @RequestBody UnidadMedida unidadMedida) {
        return unidadMedidaService.actualizar(id, unidadMedida)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Eliminar unidad de medida por ID")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Unidad de medida eliminada exitosamente"),
            @ApiResponse(responseCode = "404", description = "Unidad de medida no encontrada"),
            @ApiResponse(responseCode = "409", description = "Conflicto: la unidad de medida está siendo utilizada por uno o más artículos")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(
            @Parameter(description = "ID de la unidad de medida a eliminar", example = "1")
            @PathVariable Integer id) {
        if (unidadMedidaService.eliminar(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
