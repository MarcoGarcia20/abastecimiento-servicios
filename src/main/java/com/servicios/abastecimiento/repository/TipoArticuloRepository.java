package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.TipoArticulo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TipoArticuloRepository extends JpaRepository<TipoArticulo, Integer> {
}
