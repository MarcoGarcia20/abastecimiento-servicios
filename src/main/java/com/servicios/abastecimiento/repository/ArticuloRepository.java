package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.Articulo;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ArticuloRepository extends MongoRepository<Articulo, Integer> {

    List<Articulo> findByDescripcionContainingIgnoreCase(String descripcion);

    List<Articulo> findByIdTipoArticulo(Integer idTipoArticulo);

    List<Articulo> findByIdProveedor(Integer idProveedor);
}
