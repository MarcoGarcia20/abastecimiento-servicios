package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.model.Articulo;
import com.servicios.abastecimiento.model.Proveedor;
import com.servicios.abastecimiento.model.TipoArticulo;
import com.servicios.abastecimiento.model.UnidadMedida;
import com.servicios.abastecimiento.service.ArticuloService;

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

@RestController
@RequestMapping("/api")
public class ArticuloController {

    private final ArticuloService articuloService;

    public ArticuloController(ArticuloService articuloService) {
        this.articuloService = articuloService;
    }

    @GetMapping("/articulos")
    public List<Articulo> listarArticulos() {
        return articuloService.listarArticulos();
    }

    @GetMapping("/articulos/mayor-precio")
    public ResponseEntity<Articulo> obtenerArticuloMayorPrecio() {
        return articuloService.obtenerArticuloMayorPrecio()
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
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

    @GetMapping("/tipos")
    public List<TipoArticulo> listarTipos() {
        return articuloService.listarTipos();
    }

    @GetMapping("/unidades")
    public List<UnidadMedida> listarUnidades() {
        return articuloService.listarUnidades();
    }

    @GetMapping("/proveedores")
    public List<Proveedor> listarProveedores() {
        return articuloService.listarProveedores();
    }

    // --- ENDPOINTS C.R.U.D. CON VALIDACIÓN ---

    // POST: Crear un nuevo artículo con validación automática
    @PostMapping("/articulos")
    public ResponseEntity<Articulo> crearArticulo(@Valid @RequestBody Articulo articulo) {
        Articulo nuevoArticulo = articuloService.guardar(articulo);
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoArticulo);
    }

    // PUT: Actualizar artículo existente por ID con validación automática
    @PutMapping("/articulos/{id}")
    public ResponseEntity<Articulo> actualizarArticulo(@PathVariable Integer id, @Valid @RequestBody Articulo articulo) {
        return articuloService.actualizar(id, articulo)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // DELETE: Eliminar artículo por ID
    @DeleteMapping("/articulos/{id}")
    public ResponseEntity<Void> eliminarArticulo(@PathVariable Integer id) {
        if (articuloService.eliminar(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }   
}