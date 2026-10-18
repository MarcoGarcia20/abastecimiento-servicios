package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.Articulo;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ArticuloRepository extends MongoRepository<Articulo, Integer> {

    List<Articulo> findByDescripcionContainingIgnoreCase(String descripcion);

    List<Articulo> findByIdTipoArticulo(Integer idTipoArticulo);

    List<Articulo> findByIdProveedor(Integer idProveedor);

    Optional<Articulo> findTopByOrderByIdArticuloDesc();

    boolean existsByIdTipoArticulo(Integer idTipoArticulo);

    boolean existsByIdUnidadMedida(Integer idUnidadMedida);

    boolean existsByIdProveedor(Integer idProveedor);
}
