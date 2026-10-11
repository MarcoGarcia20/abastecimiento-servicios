package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.model.Articulo;
import com.servicios.abastecimiento.model.Proveedor;
import com.servicios.abastecimiento.model.TipoArticulo;
import com.servicios.abastecimiento.model.UnidadMedida;
import com.servicios.abastecimiento.repository.ArticuloRepository;
import com.servicios.abastecimiento.repository.ProveedorRepository;
import com.servicios.abastecimiento.repository.TipoArticuloRepository;
import com.servicios.abastecimiento.repository.UnidadMedidaRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ArticuloService {

    private final ArticuloRepository articuloRepository;
    private final TipoArticuloRepository tipoArticuloRepository;
    private final UnidadMedidaRepository unidadMedidaRepository;
    private final ProveedorRepository proveedorRepository;

    public ArticuloService(ArticuloRepository articuloRepository,
                           TipoArticuloRepository tipoArticuloRepository,
                           UnidadMedidaRepository unidadMedidaRepository,
                           ProveedorRepository proveedorRepository) {
        this.articuloRepository = articuloRepository;
        this.tipoArticuloRepository = tipoArticuloRepository;
        this.unidadMedidaRepository = unidadMedidaRepository;
        this.proveedorRepository = proveedorRepository;
    }

    public List<Articulo> listarArticulos() {
        return articuloRepository.findAll();
    }

    public Optional<Articulo> obtenerPorId(Integer id) {
        return articuloRepository.findById(id);
    }

    public List<Articulo> buscarPorDescripcion(String descripcion) {
        String termino = descripcion == null ? "" : descripcion.trim();
        if (termino.isEmpty()) {
            return List.of();
        }
        return articuloRepository.findByDescripcionContainingIgnoreCase(termino);
    }

    public List<Articulo> listarPorTipo(Integer idTipoArticulo) {
        return articuloRepository.findByTipoArticuloIdTipoArticulo(idTipoArticulo);
    }

    public List<Articulo> listarPorProveedor(Integer idProveedor) {
        return articuloRepository.findByProveedorIdProveedor(idProveedor);
    }

    public List<TipoArticulo> listarTipos() {
        return tipoArticuloRepository.findAll();
    }

    public List<UnidadMedida> listarUnidades() {
        return unidadMedidaRepository.findAll();
    }

    public List<Proveedor> listarProveedores() {
        return proveedorRepository.findAll();
    }
}
