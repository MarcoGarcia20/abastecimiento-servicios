package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.model.AuditoriaSistema;
import com.servicios.abastecimiento.model.Persona;
import com.servicios.abastecimiento.model.Trabajador;
import com.servicios.abastecimiento.repository.AuditoriaSistemaRepository;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuditoriaService {

    private final AuditoriaSistemaRepository auditoriaRepository;
    private final EntityManager entityManager;

    public AuditoriaService(
            AuditoriaSistemaRepository auditoriaRepository,
            EntityManager entityManager) {
        this.auditoriaRepository = auditoriaRepository;
        this.entityManager = entityManager;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void registrar(
            String usuarioDni,
            String usuarioNombre,
            String rol,
            String accion,
            String entidad,
            String entidadId,
            String detalle) {
        try {
            String nombreFinal = usuarioNombre;
            String rolFinal = rol;

            if ((nombreFinal == null || nombreFinal.isBlank()) && usuarioDni != null && !usuarioDni.isBlank()) {
                Trabajador t = entityManager.find(Trabajador.class, usuarioDni.trim());
                if (t != null) {
                    if (rolFinal == null || rolFinal.isBlank()) {
                        rolFinal = t.getCodCargo();
                    }
                    Persona p = entityManager.find(Persona.class, t.getCodigoPersona());
                    if (p != null) {
                        nombreFinal = p.getNombreCompleto();
                    }
                }
            }

            AuditoriaSistema ev = new AuditoriaSistema();
            ev.setFechaEvento(LocalDateTime.now());
            ev.setUsuarioDni(usuarioDni);
            ev.setUsuarioNombre(nombreFinal != null ? nombreFinal : "Sistema");
            ev.setRol(rolFinal != null ? rolFinal : "SISTEMA");
            ev.setAccion(accion);
            ev.setEntidad(entidad);
            ev.setEntidadId(entidadId);
            ev.setDetalle(detalle);
            auditoriaRepository.save(ev);
        } catch (Exception ignored) {
            // La auditoría nunca debe interrumpir una operación principal de negocio
        }
    }

    @Transactional(readOnly = true)
    public List<AuditoriaSistema> listarRecientes() {
        return auditoriaRepository.findTop100ByOrderByFechaEventoDesc();
    }
}
