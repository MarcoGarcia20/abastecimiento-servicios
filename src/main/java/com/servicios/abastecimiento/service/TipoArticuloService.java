package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.TipoArticulo;
import com.servicios.abastecimiento.repository.TipoArticuloRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class TipoArticuloService {

    private final TipoArticuloRepository tipoArticuloRepository;

    public TipoArticuloService(TipoArticuloRepository tipoArticuloRepository) {
        this.tipoArticuloRepository = tipoArticuloRepository;
    }

    public List<TipoArticulo> listarTodos() {
        return tipoArticuloRepository.findAll();
    }

    public Optional<TipoArticulo> obtenerPorId(Integer id) {
        return tipoArticuloRepository.findById(id);
    }

    public TipoArticulo guardar(TipoArticulo tipoArticulo) {
        tipoArticulo.setIdTipoArticulo(null); // Asegura creación
        return tipoArticuloRepository.save(tipoArticulo);
    }

    public Optional<TipoArticulo> actualizar(Integer id, TipoArticulo detalles) {
        return tipoArticuloRepository.findById(id).map(existente -> {
            existente.setDescripcion(detalles.getDescripcion());
            return tipoArticuloRepository.save(existente);
        });
    }

    public boolean eliminar(Integer id) {
        if (!tipoArticuloRepository.existsById(id)) {
            return false;
        }
        tipoArticuloRepository.deleteById(id);
        return true;
    }
}
