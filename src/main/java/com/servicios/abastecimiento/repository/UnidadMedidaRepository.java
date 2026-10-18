package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.UnidadMedida;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UnidadMedidaRepository extends MongoRepository<UnidadMedida, Integer> {
    Optional<UnidadMedida> findTopByOrderByIdUnidadMedidaDesc();
}
