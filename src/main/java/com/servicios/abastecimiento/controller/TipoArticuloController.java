package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.model.TipoArticulo;
import com.servicios.abastecimiento.service.TipoArticuloService;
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

@Tag(name = "Tipos de Artículo", description = "Endpoints para la gestión (CRUD) de categorías o tipos de artículos lácteos")
@RestController
@RequestMapping("/api/tipos")
public class TipoArticuloController {

    private final TipoArticuloService tipoArticuloService;

    public TipoArticuloController(TipoArticuloService tipoArticuloService) {
        this.tipoArticuloService = tipoArticuloService;
    }

    @Operation(summary = "Listar todas las categorías de productos lácteos")
    @ApiResponse(responseCode = "200", description = "Listado obtenido correctamente")
    @GetMapping
    public List<TipoArticulo> listarTodos() {
        return tipoArticuloService.listarTodos();
    }

    @Operation(summary = "Obtener categoría por ID")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Categoría encontrada"),
            @ApiResponse(responseCode = "404", description = "Categoría no encontrada")
    })
    @GetMapping("/{id}")
    public ResponseEntity<TipoArticulo> obtenerPorId(
            @Parameter(description = "ID del tipo de artículo", example = "1")
            @PathVariable Integer id) {
        return tipoArticuloService.obtenerPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Crear una nueva categoría de artículo lácteo")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Categoría creada exitosamente"),
            @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos")
    })
    @PostMapping
    public ResponseEntity<TipoArticulo> crear(
            @Valid @RequestBody TipoArticulo tipoArticulo) {
        TipoArticulo nuevo = tipoArticuloService.guardar(tipoArticulo);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevo);
    }

    @Operation(summary = "Actualizar categoría existente por ID")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Categoría actualizada exitosamente"),
            @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos"),
            @ApiResponse(responseCode = "404", description = "Categoría no encontrada")
    })
    @PutMapping("/{id}")
    public ResponseEntity<TipoArticulo> actualizar(
            @Parameter(description = "ID del tipo de artículo a actualizar", example = "1")
            @PathVariable Integer id,
            @Valid @RequestBody TipoArticulo tipoArticulo) {
        return tipoArticuloService.actualizar(id, tipoArticulo)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Eliminar categoría por ID")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Categoría eliminada exitosamente"),
            @ApiResponse(responseCode = "404", description = "Categoría no encontrada"),
            @ApiResponse(responseCode = "409", description = "Conflicto: la categoría está siendo utilizada por uno o más artículos")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(
            @Parameter(description = "ID del tipo de artículo a eliminar", example = "1")
            @PathVariable Integer id) {
        if (tipoArticuloService.eliminar(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
