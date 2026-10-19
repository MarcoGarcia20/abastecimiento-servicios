package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.model.UnidadMedida;
import com.servicios.abastecimiento.repository.UnidadMedidaRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class UnidadMedidaService {

    private final UnidadMedidaRepository unidadMedidaRepository;

    public UnidadMedidaService(UnidadMedidaRepository unidadMedidaRepository) {
        this.unidadMedidaRepository = unidadMedidaRepository;
    }

    public List<UnidadMedida> listarTodos() {
        return unidadMedidaRepository.findAll();
    }

    public Optional<UnidadMedida> obtenerPorId(Integer id) {
        return unidadMedidaRepository.findById(id);
    }

    public UnidadMedida guardar(UnidadMedida unidadMedida) {
        unidadMedida.setIdUnidadMedida(null); // Asegura creación
        return unidadMedidaRepository.save(unidadMedida);
    }

    public Optional<UnidadMedida> actualizar(Integer id, UnidadMedida detalles) {
        return unidadMedidaRepository.findById(id).map(existente -> {
            existente.setDescripcion(detalles.getDescripcion());
            return unidadMedidaRepository.save(existente);
        });
    }

    public boolean eliminar(Integer id) {
        if (!unidadMedidaRepository.existsById(id)) {
            return false;
        }
        unidadMedidaRepository.deleteById(id);
        return true;
    }
}
