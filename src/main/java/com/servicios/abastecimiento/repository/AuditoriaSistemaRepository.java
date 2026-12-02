package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.AuditoriaSistema;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditoriaSistemaRepository extends JpaRepository<AuditoriaSistema, Long> {
    List<AuditoriaSistema> findTop100ByOrderByFechaEventoDesc();
}
