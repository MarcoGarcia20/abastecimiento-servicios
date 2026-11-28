package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.UsuarioSistema;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UsuarioSistemaRepository extends JpaRepository<UsuarioSistema, Integer> {

    Optional<UsuarioSistema> findByDni(String dni);

    Optional<UsuarioSistema> findByCorreoIgnoreCase(String correo);

    boolean existsByDni(String dni);

    boolean existsByCorreoIgnoreCase(String correo);
}
