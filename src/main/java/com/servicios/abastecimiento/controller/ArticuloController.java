package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.model.Articulo;
import com.servicios.abastecimiento.model.Proveedor;
import com.servicios.abastecimiento.model.TipoArticulo;
import com.servicios.abastecimiento.model.UnidadMedida;
import com.servicios.abastecimiento.service.ArticuloService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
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
}
