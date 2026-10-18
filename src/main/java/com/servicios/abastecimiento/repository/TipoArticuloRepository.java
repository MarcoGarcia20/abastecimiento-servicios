package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.TipoArticulo;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TipoArticuloRepository extends MongoRepository<TipoArticulo, Integer> {
}
