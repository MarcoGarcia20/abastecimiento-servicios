package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.model.Proveedor;
import com.servicios.abastecimiento.repository.ProveedorRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ProveedorService {

    private final ProveedorRepository proveedorRepository;

    public ProveedorService(ProveedorRepository proveedorRepository) {
        this.proveedorRepository = proveedorRepository;
    }

    public List<Proveedor> listarTodos() {
        return proveedorRepository.findAll();
    }

    public Optional<Proveedor> obtenerPorId(Integer id) {
        return proveedorRepository.findById(id);
    }

    public Optional<Proveedor> obtenerPorRuc(String ruc) {
        return proveedorRepository.findByRuc(ruc);
    }

    public Proveedor guardar(Proveedor proveedor) {
        proveedor.setIdProveedor(null); // Asegura creación
        if (proveedorRepository.existsByRuc(proveedor.getRuc())) {
            throw new IllegalArgumentException("Ya existe un proveedor registrado con el RUC: " + proveedor.getRuc());
        }
        return proveedorRepository.save(proveedor);
    }

    public Optional<Proveedor> actualizar(Integer id, Proveedor detalles) {
        return proveedorRepository.findById(id).map(existente -> {
            if (proveedorRepository.existsByRucAndIdProveedorNot(detalles.getRuc(), id)) {
                throw new IllegalArgumentException("El RUC " + detalles.getRuc() + " ya está registrado en otro proveedor");
            }
            existente.setRuc(detalles.getRuc());
            existente.setNombre(detalles.getNombre());
            return proveedorRepository.save(existente);
        });
    }

    public boolean eliminar(Integer id) {
        if (!proveedorRepository.existsById(id)) {
            return false;
        }
        proveedorRepository.deleteById(id);
        return true;
    }
}
