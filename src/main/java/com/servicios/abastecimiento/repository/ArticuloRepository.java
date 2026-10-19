package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.Articulo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ArticuloRepository extends JpaRepository<Articulo, Integer> {

    List<Articulo> findByDescripcionContainingIgnoreCase(String descripcion);

    List<Articulo> findByTipoArticuloIdTipoArticulo(Integer idTipoArticulo);

    List<Articulo> findByProveedorIdProveedor(Integer idProveedor);

    Optional<Articulo> findFirstByOrderByPrecioDesc();
}
