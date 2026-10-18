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

    private Articulo enriquecer(Articulo a) {
        if (a == null) return null;
        if (a.getIdTipoArticulo() != null) {
            tipoArticuloRepository.findById(a.getIdTipoArticulo()).ifPresent(a::setTipoArticulo);
        }
        if (a.getIdUnidadMedida() != null) {
            unidadMedidaRepository.findById(a.getIdUnidadMedida()).ifPresent(a::setUnidadMedida);
        }
        if (a.getIdProveedor() != null) {
            proveedorRepository.findById(a.getIdProveedor()).ifPresent(a::setProveedor);
        }
        return a;
    }

    public List<Articulo> listarArticulos() {
        return articuloRepository.findAll().stream().map(this::enriquecer).toList();
    }

    public Optional<Articulo> obtenerPorId(Integer id) {
        return articuloRepository.findById(id).map(this::enriquecer);
    }

    public List<Articulo> buscarPorDescripcion(String descripcion) {
        String termino = descripcion == null ? "" : descripcion.trim();
        if (termino.isEmpty()) {
            return List.of();
        }
        return articuloRepository.findByDescripcionContainingIgnoreCase(termino)
                .stream()
                .map(this::enriquecer)
                .toList();
    }

    public List<Articulo> listarPorTipo(Integer idTipoArticulo) {
        return articuloRepository.findByIdTipoArticulo(idTipoArticulo)
                .stream()
                .map(this::enriquecer)
                .toList();
    }

    public List<Articulo> listarPorProveedor(Integer idProveedor) {
        return articuloRepository.findByIdProveedor(idProveedor)
                .stream()
                .map(this::enriquecer)
                .toList();
    }

    // ==========================================
    // CRUD ARTÍCULO
    // ==========================================
    public Articulo crearArticulo(Articulo a) {
        if (a.getIdArticulo() == null || a.getIdArticulo() <= 0) {
            int nextId = articuloRepository.findTopByOrderByIdArticuloDesc()
                    .map(top -> top.getIdArticulo() + 1)
                    .orElse(1);
            a.setIdArticulo(nextId);
        }
        if (a.getIdTipoArticulo() == null && a.getTipoArticulo() != null) {
            a.setIdTipoArticulo(a.getTipoArticulo().getIdTipoArticulo());
        }
        if (a.getIdUnidadMedida() == null && a.getUnidadMedida() != null) {
            a.setIdUnidadMedida(a.getUnidadMedida().getIdUnidadMedida());
        }
        if (a.getIdProveedor() == null && a.getProveedor() != null) {
            a.setIdProveedor(a.getProveedor().getIdProveedor());
        }
        Articulo guardado = articuloRepository.save(a);
        return enriquecer(guardado);
    }

    public Optional<Articulo> actualizarArticulo(Integer id, Articulo a) {
        return articuloRepository.findById(id).map(existente -> {
            existente.setDescripcion(a.getDescripcion());
            existente.setPrecio(a.getPrecio());

            Integer tipoId = a.getIdTipoArticulo() != null ? a.getIdTipoArticulo() :
                    (a.getTipoArticulo() != null ? a.getTipoArticulo().getIdTipoArticulo() : existente.getIdTipoArticulo());
            existente.setIdTipoArticulo(tipoId);

            Integer umId = a.getIdUnidadMedida() != null ? a.getIdUnidadMedida() :
                    (a.getUnidadMedida() != null ? a.getUnidadMedida().getIdUnidadMedida() : existente.getIdUnidadMedida());
            existente.setIdUnidadMedida(umId);

            Integer provId = a.getIdProveedor() != null ? a.getIdProveedor() :
                    (a.getProveedor() != null ? a.getProveedor().getIdProveedor() : existente.getIdProveedor());
            existente.setIdProveedor(provId);

            Articulo guardado = articuloRepository.save(existente);
            return enriquecer(guardado);
        });
    }

    public boolean eliminarArticulo(Integer id) {
        if (!articuloRepository.existsById(id)) {
            return false;
        }
        articuloRepository.deleteById(id);
        return true;
    }

    // ==========================================
    // CRUD TIPO ARTÍCULO
    // ==========================================
    public List<TipoArticulo> listarTipos() {
        return tipoArticuloRepository.findAll();
    }

    public Optional<TipoArticulo> obtenerTipoPorId(Integer id) {
        return tipoArticuloRepository.findById(id);
    }

    public TipoArticulo crearTipo(TipoArticulo t) {
        if (t.getIdTipoArticulo() == null || t.getIdTipoArticulo() <= 0) {
            int nextId = tipoArticuloRepository.findTopByOrderByIdTipoArticuloDesc()
                    .map(top -> top.getIdTipoArticulo() + 1)
                    .orElse(1);
            t.setIdTipoArticulo(nextId);
        }
        return tipoArticuloRepository.save(t);
    }

    public Optional<TipoArticulo> actualizarTipo(Integer id, TipoArticulo t) {
        return tipoArticuloRepository.findById(id).map(existente -> {
            existente.setDescripcion(t.getDescripcion());
            return tipoArticuloRepository.save(existente);
        });
    }

    public boolean eliminarTipo(Integer id) {
        if (!tipoArticuloRepository.existsById(id)) {
            return false;
        }
        if (articuloRepository.existsByIdTipoArticulo(id)) {
            throw new IllegalStateException("No se puede eliminar el tipo de artículo porque existen artículos asociados.");
        }
        tipoArticuloRepository.deleteById(id);
        return true;
    }

    // ==========================================
    // CRUD UNIDAD DE MEDIDA
    // ==========================================
    public List<UnidadMedida> listarUnidades() {
        return unidadMedidaRepository.findAll();
    }

    public Optional<UnidadMedida> obtenerUnidadPorId(Integer id) {
        return unidadMedidaRepository.findById(id);
    }

    public UnidadMedida crearUnidad(UnidadMedida u) {
        if (u.getIdUnidadMedida() == null || u.getIdUnidadMedida() <= 0) {
            int nextId = unidadMedidaRepository.findTopByOrderByIdUnidadMedidaDesc()
                    .map(top -> top.getIdUnidadMedida() + 1)
                    .orElse(1);
            u.setIdUnidadMedida(nextId);
        }
        return unidadMedidaRepository.save(u);
    }

    public Optional<UnidadMedida> actualizarUnidad(Integer id, UnidadMedida u) {
        return unidadMedidaRepository.findById(id).map(existente -> {
            existente.setDescripcion(u.getDescripcion());
            return unidadMedidaRepository.save(existente);
        });
    }

    public boolean eliminarUnidad(Integer id) {
        if (!unidadMedidaRepository.existsById(id)) {
            return false;
        }
        if (articuloRepository.existsByIdUnidadMedida(id)) {
            throw new IllegalStateException("No se puede eliminar la unidad de medida porque existen artículos asociados.");
        }
        unidadMedidaRepository.deleteById(id);
        return true;
    }

    // ==========================================
    // CRUD PROVEEDOR
    // ==========================================
    public List<Proveedor> listarProveedores() {
        return proveedorRepository.findAll();
    }

    public Optional<Proveedor> obtenerProveedorPorId(Integer id) {
        return proveedorRepository.findById(id);
    }

    public Proveedor crearProveedor(Proveedor p) {
        if (p.getIdProveedor() == null || p.getIdProveedor() <= 0) {
            int nextId = proveedorRepository.findTopByOrderByIdProveedorDesc()
                    .map(top -> top.getIdProveedor() + 1)
                    .orElse(1);
            p.setIdProveedor(nextId);
        }
        return proveedorRepository.save(p);
    }

    public Optional<Proveedor> actualizarProveedor(Integer id, Proveedor p) {
        return proveedorRepository.findById(id).map(existente -> {
            existente.setRuc(p.getRuc());
            existente.setNombre(p.getNombre());
            return proveedorRepository.save(existente);
        });
    }

    public boolean eliminarProveedor(Integer id) {
        if (!proveedorRepository.existsById(id)) {
            return false;
        }
        if (articuloRepository.existsByIdProveedor(id)) {
            throw new IllegalStateException("No se puede eliminar el proveedor porque existen artículos asociados.");
        }
        proveedorRepository.deleteById(id);
        return true;
    }
}
