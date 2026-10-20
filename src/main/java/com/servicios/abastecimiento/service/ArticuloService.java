package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.exception.ResourceNotFoundException;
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

    public Optional<Articulo> obtenerArticuloMayorPrecio() {
        return articuloRepository.findFirstByOrderByPrecioDesc();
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

    public Articulo guardar(Articulo articulo) {
        articulo.setIdArticulo(null);

        // Cargar las entidades completas desde la BD para asegurar existencia e integridad
        if (articulo.getTipoArticulo() != null && articulo.getTipoArticulo().getIdTipoArticulo() != null) {
            TipoArticulo tipo = tipoArticuloRepository.findById(articulo.getTipoArticulo().getIdTipoArticulo())
                    .orElseThrow(() -> new ResourceNotFoundException("Tipo de artículo no encontrado con ID: " + articulo.getTipoArticulo().getIdTipoArticulo()));
            articulo.setTipoArticulo(tipo);
        } else {
            throw new IllegalArgumentException("Debe especificar un tipo de artículo válido con su ID.");
        }

        if (articulo.getUnidadMedida() != null && articulo.getUnidadMedida().getIdUnidadMedida() != null) {
            UnidadMedida unidad = unidadMedidaRepository.findById(articulo.getUnidadMedida().getIdUnidadMedida())
                    .orElseThrow(() -> new ResourceNotFoundException("Unidad de medida no encontrada con ID: " + articulo.getUnidadMedida().getIdUnidadMedida()));
            articulo.setUnidadMedida(unidad);
        } else {
            throw new IllegalArgumentException("Debe especificar una unidad de medida válida con su ID.");
        }

        if (articulo.getProveedor() != null && articulo.getProveedor().getIdProveedor() != null) {
            Proveedor proveedor = proveedorRepository.findById(articulo.getProveedor().getIdProveedor())
                    .orElseThrow(() -> new ResourceNotFoundException("Proveedor no encontrado con ID: " + articulo.getProveedor().getIdProveedor()));
            articulo.setProveedor(proveedor);
        } else {
            throw new IllegalArgumentException("Debe especificar un proveedor válido con su ID.");
        }

        return articuloRepository.save(articulo);
    }

    public Optional<Articulo> actualizar(Integer id, Articulo articuloDetalles) {
        return articuloRepository.findById(id).map(articuloExistente -> {
            articuloExistente.setDescripcion(articuloDetalles.getDescripcion());
            articuloExistente.setPrecio(articuloDetalles.getPrecio());

            if (articuloDetalles.getTipoArticulo() != null && articuloDetalles.getTipoArticulo().getIdTipoArticulo() != null) {
                TipoArticulo tipo = tipoArticuloRepository.findById(articuloDetalles.getTipoArticulo().getIdTipoArticulo())
                        .orElseThrow(() -> new ResourceNotFoundException("Tipo de artículo no encontrado con ID: " + articuloDetalles.getTipoArticulo().getIdTipoArticulo()));
                articuloExistente.setTipoArticulo(tipo);
            }

            if (articuloDetalles.getUnidadMedida() != null && articuloDetalles.getUnidadMedida().getIdUnidadMedida() != null) {
                UnidadMedida unidad = unidadMedidaRepository.findById(articuloDetalles.getUnidadMedida().getIdUnidadMedida())
                        .orElseThrow(() -> new ResourceNotFoundException("Unidad de medida no encontrada con ID: " + articuloDetalles.getUnidadMedida().getIdUnidadMedida()));
                articuloExistente.setUnidadMedida(unidad);
            }

            if (articuloDetalles.getProveedor() != null && articuloDetalles.getProveedor().getIdProveedor() != null) {
                Proveedor proveedor = proveedorRepository.findById(articuloDetalles.getProveedor().getIdProveedor())
                        .orElseThrow(() -> new ResourceNotFoundException("Proveedor no encontrado con ID: " + articuloDetalles.getProveedor().getIdProveedor()));
                articuloExistente.setProveedor(proveedor);
            }

            return articuloRepository.save(articuloExistente);
        });
    }

    public boolean eliminar(Integer id) {
        if (articuloRepository.existsById(id)) {
            articuloRepository.deleteById(id);
            return true;
        }
        return false;
    }
}
