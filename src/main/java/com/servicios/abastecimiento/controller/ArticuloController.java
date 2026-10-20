package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.model.Articulo;
import com.servicios.abastecimiento.service.ArticuloService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Artículos", description = "Endpoints para la consulta y gestión integral (CRUD) de artículos de abastecimiento lácteo")
@RestController
@RequestMapping("/api/articulos")
public class ArticuloController {

    private final ArticuloService articuloService;

    public ArticuloController(ArticuloService articuloService) {
        this.articuloService = articuloService;
    }

    @Operation(summary = "Listar todos los artículos del catálogo de lácteos")
    @ApiResponse(responseCode = "200", description = "Lista completa de artículos")
    @GetMapping
    public List<Articulo> listarArticulos() {
        return articuloService.listarArticulos();
    }

    @Operation(summary = "Obtener el artículo con el mayor precio de venta")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Artículo de mayor precio retornado exitosamente"),
            @ApiResponse(responseCode = "404", description = "No hay artículos registrados")
    })
    @GetMapping("/mayor-precio")
    public ResponseEntity<Articulo> obtenerArticuloMayorPrecio() {
        return articuloService.obtenerArticuloMayorPrecio()
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Obtener artículo individual por su ID")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Artículo encontrado"),
            @ApiResponse(responseCode = "404", description = "Artículo no encontrado")
    })
    @GetMapping("/{id}")
    public ResponseEntity<Articulo> obtenerArticuloPorId(
            @Parameter(description = "Identificador único del artículo", example = "1")
            @PathVariable Integer id) {
        return articuloService.obtenerPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Buscar artículos que contengan el término en su descripción")
    @ApiResponse(responseCode = "200", description = "Lista de artículos coincidentes")
    @GetMapping("/buscar")
    public List<Articulo> buscarArticulos(
            @Parameter(description = "Palabra clave o término de búsqueda (ej. queso, leche)", example = "queso")
            @RequestParam String termino) {
        return articuloService.buscarPorDescripcion(termino);
    }

    @Operation(summary = "Listar artículos filtrados por categoría (Tipo de Artículo)")
    @ApiResponse(responseCode = "200", description = "Artículos de la categoría especificada")
    @GetMapping("/tipo/{idTipo}")
    public List<Articulo> listarPorTipo(
            @Parameter(description = "ID del tipo de artículo", example = "1")
            @PathVariable Integer idTipo) {
        return articuloService.listarPorTipo(idTipo);
    }

    @Operation(summary = "Listar artículos filtrados por empresa proveedora")
    @ApiResponse(responseCode = "200", description = "Artículos suministrados por el proveedor indicado")
    @GetMapping("/proveedor/{idProveedor}")
    public List<Articulo> listarPorProveedor(
            @Parameter(description = "ID del proveedor", example = "1")
            @PathVariable Integer idProveedor) {
        return articuloService.listarPorProveedor(idProveedor);
    }

    // --- OPERACIONES C.R.U.D. ---

    @Operation(summary = "Crear un nuevo artículo en el catálogo")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Artículo registrado exitosamente"),
            @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos o entidades foráneas no especificadas"),
            @ApiResponse(responseCode = "404", description = "Tipo de artículo, unidad de medida o proveedor no encontrado")
    })
    @PostMapping
    public ResponseEntity<Articulo> crearArticulo(@Valid @RequestBody Articulo articulo) {
        Articulo nuevoArticulo = articuloService.guardar(articulo);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoArticulo);
    }

    @Operation(summary = "Actualizar información de un artículo existente por ID")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Artículo actualizado exitosamente"),
            @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos"),
            @ApiResponse(responseCode = "404", description = "Artículo o entidades foráneas no encontradas")
    })
    @PutMapping("/{id}")
    public ResponseEntity<Articulo> actualizarArticulo(
            @Parameter(description = "ID del artículo a actualizar", example = "1")
            @PathVariable Integer id,
            @Valid @RequestBody Articulo articulo) {
        return articuloService.actualizar(id, articulo)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Eliminar un artículo por ID")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Artículo eliminado exitosamente"),
            @ApiResponse(responseCode = "404", description = "Artículo no encontrado")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarArticulo(
            @Parameter(description = "ID del artículo a eliminar", example = "1")
            @PathVariable Integer id) {
        if (articuloService.eliminar(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}