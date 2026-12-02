package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.entity.ChatMensaje;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatMensajeRepository extends JpaRepository<ChatMensaje, Long> {

    List<ChatMensaje> findTop80ByCanalOrderByFechaEnvioDesc(String canal);
}
