package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.Proveedor;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ProveedorRepository extends MongoRepository<Proveedor, Integer> {
    Optional<Proveedor> findByRuc(String ruc);
    Optional<Proveedor> findTopByOrderByIdProveedorDesc();
}
