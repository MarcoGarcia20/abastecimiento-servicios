package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.model.Articulo;
import com.servicios.abastecimiento.model.Proveedor;
import com.servicios.abastecimiento.model.TipoArticulo;
import com.servicios.abastecimiento.model.UnidadMedida;
import com.servicios.abastecimiento.service.ArticuloService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ArticuloController {

    private final ArticuloService articuloService;

    public ArticuloController(ArticuloService articuloService) {
        this.articuloService = articuloService;
    }

    // ==========================================
    // ENDPOINTS ARTÍCULOS
    // ==========================================
    @GetMapping("/articulos")
    public List<Articulo> listarArticulos() {
        return articuloService.listarArticulos();
    }

    @GetMapping("/articulos/{id}")
    public ResponseEntity<Articulo> obtenerArticuloPorId(@PathVariable Integer id) {
        return articuloService.obtenerPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/articulos/buscar")
    public List<Articulo> buscarArticulos(@RequestParam String termino) {
        return articuloService.buscarPorDescripcion(termino);
    }

    @GetMapping("/articulos/tipo/{idTipo}")
    public List<Articulo> listarPorTipo(@PathVariable Integer idTipo) {
        return articuloService.listarPorTipo(idTipo);
    }

    @GetMapping("/articulos/proveedor/{idProveedor}")
    public List<Articulo> listarPorProveedor(@PathVariable Integer idProveedor) {
        return articuloService.listarPorProveedor(idProveedor);
    }

    @PostMapping("/articulos")
    public ResponseEntity<Articulo> crearArticulo(@RequestBody Articulo articulo) {
        Articulo creado = articuloService.crearArticulo(articulo);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    @PutMapping("/articulos/{id}")
    public ResponseEntity<Articulo> actualizarArticulo(@PathVariable Integer id, @RequestBody Articulo articulo) {
        return articuloService.actualizarArticulo(id, articulo)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/articulos/{id}")
    public ResponseEntity<Void> eliminarArticulo(@PathVariable Integer id) {
        if (articuloService.eliminarArticulo(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }

    // ==========================================
    // ENDPOINTS TIPOS DE ARTÍCULO
    // ==========================================
    @GetMapping("/tipos")
    public List<TipoArticulo> listarTipos() {
        return articuloService.listarTipos();
    }

    @GetMapping("/tipos/{id}")
    public ResponseEntity<TipoArticulo> obtenerTipoPorId(@PathVariable Integer id) {
        return articuloService.obtenerTipoPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/tipos")
    public ResponseEntity<TipoArticulo> crearTipo(@RequestBody TipoArticulo tipo) {
        TipoArticulo creado = articuloService.crearTipo(tipo);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    @PutMapping("/tipos/{id}")
    public ResponseEntity<TipoArticulo> actualizarTipo(@PathVariable Integer id, @RequestBody TipoArticulo tipo) {
        return articuloService.actualizarTipo(id, tipo)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/tipos/{id}")
    public ResponseEntity<Void> eliminarTipo(@PathVariable Integer id) {
        if (articuloService.eliminarTipo(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }

    // ==========================================
    // ENDPOINTS UNIDADES DE MEDIDA
    // ==========================================
    @GetMapping("/unidades")
    public List<UnidadMedida> listarUnidades() {
        return articuloService.listarUnidades();
    }

    @GetMapping("/unidades/{id}")
    public ResponseEntity<UnidadMedida> obtenerUnidadPorId(@PathVariable Integer id) {
        return articuloService.obtenerUnidadPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/unidades")
    public ResponseEntity<UnidadMedida> crearUnidad(@RequestBody UnidadMedida unidad) {
        UnidadMedida creada = articuloService.crearUnidad(unidad);
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }

    @PutMapping("/unidades/{id}")
    public ResponseEntity<UnidadMedida> actualizarUnidad(@PathVariable Integer id, @RequestBody UnidadMedida unidad) {
        return articuloService.actualizarUnidad(id, unidad)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/unidades/{id}")
    public ResponseEntity<Void> eliminarUnidad(@PathVariable Integer id) {
        if (articuloService.eliminarUnidad(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }

    // ==========================================
    // ENDPOINTS PROVEEDORES
    // ==========================================
    @GetMapping("/proveedores")
    public List<Proveedor> listarProveedores() {
        return articuloService.listarProveedores();
    }

    @GetMapping("/proveedores/{id}")
    public ResponseEntity<Proveedor> obtenerProveedorPorId(@PathVariable Integer id) {
        return articuloService.obtenerProveedorPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/proveedores")
    public ResponseEntity<Proveedor> crearProveedor(@RequestBody Proveedor proveedor) {
        Proveedor creado = articuloService.crearProveedor(proveedor);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    @PutMapping("/proveedores/{id}")
    public ResponseEntity<Proveedor> actualizarProveedor(@PathVariable Integer id, @RequestBody Proveedor proveedor) {
        return articuloService.actualizarProveedor(id, proveedor)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/proveedores/{id}")
    public ResponseEntity<Void> eliminarProveedor(@PathVariable Integer id) {
        if (articuloService.eliminarProveedor(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }

    // ==========================================
    // MANEJO DE EXCEPCIONES DE CONFLICTO
    // ==========================================
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> manejarConflicto(IllegalStateException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", ex.getMessage()));
    }
}
