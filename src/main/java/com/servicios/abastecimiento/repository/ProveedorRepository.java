package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.Proveedor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ProveedorRepository extends JpaRepository<Proveedor, Integer> {
    Optional<Proveedor> findByRuc(String ruc);
    boolean existsByRuc(String ruc);
    boolean existsByRucAndIdProveedorNot(String ruc, Integer idProveedor);
}
