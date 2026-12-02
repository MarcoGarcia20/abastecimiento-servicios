package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.AutorizarLoteRequest;
import com.servicios.abastecimiento.dto.AutorizarLoteResponse;
import com.servicios.abastecimiento.dto.AutorizarValeRequest;
import com.servicios.abastecimiento.dto.AutorizarValeResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.model.Trabajador;
import com.servicios.abastecimiento.realtime.RealtimeEventService;
import com.servicios.abastecimiento.repository.LogisValesRepository;
import com.servicios.abastecimiento.security.SecuritySanitizer;

import jakarta.persistence.EntityManager;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class ValesAutorizacionService {

    private static final int ESTADO_EMITIDO = 0;
    private static final int ESTADO_AUTORIZADO = 1;
    private static final String CARGO_JEFE = "JEFE";
    private static final String CARGO_ADMIN = "ADMIN";

    private final LogisValesRepository logisValesRepository;
    private final EntityManager entityManager;
    private final AuditoriaService auditoriaService;
    private final RealtimeEventService realtimeEventService;

    public ValesAutorizacionService(
            LogisValesRepository logisValesRepository,
            EntityManager entityManager,
            AuditoriaService auditoriaService,
            RealtimeEventService realtimeEventService) {

        this.logisValesRepository = logisValesRepository;
        this.entityManager = entityManager;
        this.auditoriaService = auditoriaService;
        this.realtimeEventService = realtimeEventService;
    }

    /**
     * Autoriza un vale de combustible por un Jefe.
     *
     * Reglas:
     * 1. El vale debe existir y estar activo.
     * 2. El autorizador debe existir, estar activo y tener cargo JEFE.
     * 3. El autorizador NO puede ser la misma persona que emitió/solicitó el vale.
     * 4. Puede haber más de un jefe en el sistema, pero solo UNO autoriza el vale (transición única 0 -> 1).
     */
    @Transactional
    public AutorizarValeResponse autorizarVale(
            AutorizarValeRequest request) {

        // 1. Validar solicitud
        if (request == null
                || request.getCodigoVale() == null
                || request.getCodigoVale().isBlank()) {

            throw new BusinessRuleException(
                    "Debe proporcionar un código de vale válido."
            );
        }

        String codigoVale = request.getCodigoVale().trim();

        if (codigoVale.length() > 10) {
            throw new BusinessRuleException(
                    "El código del vale no puede superar 10 caracteres."
            );
        }

        String dniAutorizador = request.getDniAutorizador() == null
                ? ""
                : request.getDniAutorizador().trim();

        if (dniAutorizador.isEmpty() || !dniAutorizador.matches("\\d{8}")) {
            throw new BusinessRuleException(
                    "Debe proporcionar el DNI válido (8 dígitos) del Jefe que autoriza el vale."
            );
        }

        // 2. Validar que quien autoriza exista, esté activo y tenga el cargo de JEFE
        Trabajador autorizador = entityManager.find(
                Trabajador.class, dniAutorizador
        );

        if (autorizador == null) {
            throw new ResourceNotFoundException(
                    "No existe el trabajador autorizador con DNI: " + dniAutorizador
            );
        }

        if (Boolean.FALSE.equals(autorizador.getCodEstado())) {
            throw new BusinessRuleException(
                    "El jefe autorizador con DNI '" + dniAutorizador + "' se encuentra inactivo."
            );
        }

        if (!CARGO_JEFE.equalsIgnoreCase(autorizador.getCodCargo())
                && !CARGO_ADMIN.equalsIgnoreCase(autorizador.getCodCargo())) {
            throw new BusinessRuleException(
                    "El trabajador con DNI '" + dniAutorizador
                    + "' tiene el cargo '" + autorizador.getCodCargo()
                    + "'. Regla de negocio: Solo un trabajador con cargo JEFE o ADMIN puede autorizar un vale."
            );
        }

        // 3. Buscar el vale con bloqueo transaccional (garantiza que solo 1 jefe lo autorice)
        LogisVales vale = logisValesRepository
                .buscarPorCodigoConBloqueo(codigoVale)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "No existe el vale con código: "
                                        + codigoVale
                        )
                );

        // 4. Verificar que se encuentre activo
        if (!Boolean.TRUE.equals(vale.getEstado())) {

            throw new BusinessRuleException(
                    "El vale '" + codigoVale
                            + "' no puede autorizarse porque está inactivo."
            );
        }

        // 5. Regla Anti-Autoautorización: una misma persona NO puede autorizar su propio vale
        if (dniAutorizador.equals(vale.getCodTrabajador())
                || dniAutorizador.equals(vale.getUsuario())) {

            throw new BusinessRuleException(
                    "El trabajador con DNI '" + dniAutorizador
                    + "' no puede autorizar su propio vale. Debe ser autorizado por un Jefe de cargo superior distinto al emisor."
            );
        }

        // 6. Obtener estado actual
        Integer estadoAnterior = vale.getEstadoVale();

        if (estadoAnterior == null) {

            throw new BusinessRuleException(
                    "El vale '" + codigoVale
                            + "' no tiene un estado válido."
            );
        }

        // 7. Evitar autorización duplicada (puede haber varios jefes, pero solo uno autoriza)
        if (estadoAnterior.equals(ESTADO_AUTORIZADO)) {

            String jefePrevio = vale.getUsuarioAutoriza() != null
                    ? " por el Jefe DNI " + vale.getUsuarioAutoriza()
                    : "";
            throw new BusinessRuleException(
                    "El vale '" + codigoVale
                            + "' ya se encuentra AUTORIZADO" + jefePrevio
                            + ". Solo un jefe puede autorizar cada vale."
            );
        }

        // 8. Impedir autorización de vales anulados
        if (estadoAnterior.equals(4)) {

            throw new BusinessRuleException(
                    "El vale '" + codigoVale
                            + "' está ANULADO y no puede autorizarse."
            );
        }

        // 9. Validar transición permitida
        if (!estadoAnterior.equals(ESTADO_EMITIDO)) {

            throw new BusinessRuleException(
                    "No se puede autorizar el vale '"
                            + codigoVale
                            + "'. Estado actual: "
                            + describirEstado(estadoAnterior)
                            + ". Solo se autorizan vales EMITIDOS (0)."
            );
        }

        // 10. Actualizar estado, firma digital opcional y registrar al único Jefe autorizador
        LocalDateTime fechaAutorizacion = LocalDateTime.now();
        vale.setEstadoVale(ESTADO_AUTORIZADO);
        vale.setUsuarioAutoriza(dniAutorizador);
        vale.setFechaAutorizacion(fechaAutorizacion);

        String firma = SecuritySanitizer.validarImagenBase64(
                request.getFirmaAutorizador(), 350_000, "firma del autorizador"
        );
        if (firma != null) {
            vale.setFirmaAutorizador(firma);
        }

        // 11. Guardar cambios en PostgreSQL
        LogisVales valeGuardado =
                logisValesRepository.saveAndFlush(vale);

        auditoriaService.registrar(
                dniAutorizador,
                null,
                autorizador.getCodCargo(),
                "AUTORIZAR_VALE",
                "VALE",
                valeGuardado.getCodigoVale(),
                "Vale autorizado" + (valeGuardado.getFirmaAutorizador() != null ? " con firma manuscrita digital" : "")
        );

        realtimeEventService.publicarEventoVale(
                "AUTORIZADO",
                valeGuardado.getCodigoVale(),
                1,
                autorizador.getCodCargo() + " DNI " + dniAutorizador,
                "Vale #" + valeGuardado.getCodigoVale() + " autorizado y listo para despacho con QR"
        );

        // 12. Construir respuesta
        return new AutorizarValeResponse(
                "Vale autorizado correctamente por DNI " + dniAutorizador,
                valeGuardado.getCodigoVale(),
                estadoAnterior,
                valeGuardado.getEstadoVale(),
                "AUTORIZADO",
                valeGuardado.getUsuarioAutoriza(),
                valeGuardado.getFechaEmision(),
                valeGuardado.getFechaAutorizacion()
        );
    }

    @Transactional
    public AutorizarLoteResponse autorizarLote(AutorizarLoteRequest request) {
        if (request == null || request.getCodigosVales() == null || request.getCodigosVales().isEmpty()) {
            throw new BusinessRuleException("Debe seleccionar al menos un vale para autorizar en lote.");
        }
        Set<String> unicos = new LinkedHashSet<>();
        for (String c : request.getCodigosVales()) {
            if (c != null && !c.isBlank()) {
                unicos.add(c.trim());
            }
        }
        if (unicos.isEmpty()) {
            throw new BusinessRuleException("Debe seleccionar al menos un código de vale válido.");
        }

        List<String> autorizados = new ArrayList<>();
        for (String codigo : unicos) {
            AutorizarValeRequest single = new AutorizarValeRequest(
                    codigo,
                    request.getDniAutorizador(),
                    request.getFirmaAutorizador()
            );
            AutorizarValeResponse r = autorizarVale(single);
            autorizados.add(r.getCodigoVale());
        }

        return new AutorizarLoteResponse(
                String.format("Se autorizaron %d vale(s) correctamente en lote.", autorizados.size()),
                autorizados.size(),
                request.getDniAutorizador().trim(),
                autorizados
        );
    }

    private String describirEstado(Integer estado) {

        if (estado == null) {
            return "DESCONOCIDO";
        }

        return switch (estado) {
            case 0 -> "0 - EMITIDO";
            case 1 -> "1 - AUTORIZADO";
            case 3 -> "3 - USADO";
            case 4 -> "4 - ANULADO";
            default -> estado + " - NO DEFINIDO";
        };
    }
}
