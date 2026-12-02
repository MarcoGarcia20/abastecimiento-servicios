
package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.AnularValeRequest;
import com.servicios.abastecimiento.dto.AnularValeResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.realtime.RealtimeEventService;
import com.servicios.abastecimiento.repository.LogisValesRepository;
import com.servicios.abastecimiento.security.SecuritySanitizer;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class ValesAnulacionService {

    private static final int ESTADO_EMITIDO = 0;
    private static final int ESTADO_AUTORIZADO = 1;
    private static final int ESTADO_ANULADO = 4;

    private final LogisValesRepository valesRepository;
    private final AuditoriaService auditoriaService;
    private final RealtimeEventService realtimeEventService;

    public ValesAnulacionService(
            LogisValesRepository valesRepository,
            AuditoriaService auditoriaService,
            RealtimeEventService realtimeEventService) {

        this.valesRepository = valesRepository;
        this.auditoriaService = auditoriaService;
        this.realtimeEventService = realtimeEventService;
    }

    /**
     * Anula un vale emitido o autorizado.
     *
     * Reglas:
     * 1. El vale debe existir.
     * 2. Debe estar activo.
     * 3. Debe encontrarse en estado 0 o 1.
     * 4. No debe tener consumo registrado.
     * 5. No debe tener una factura asociada.
     * 6. El motivo de anulación es obligatorio.
     * 7. No se permite anular dos veces.
     *
     * La operación se ejecuta en una transacción.
     */
    @Transactional
    public AnularValeResponse anularVale(
            AnularValeRequest request) {

        // 1. Validar solicitud
        if (request == null) {
            throw new BusinessRuleException(
                    "La solicitud de anulación es obligatoria."
            );
        }

        String codigo = limpiar(request.getCodigoVale());

        if (codigo.isEmpty() || codigo.length() > 10) {
            throw new BusinessRuleException(
                    "Debe proporcionar un código de vale válido."
            );
        }

        String motivo = SecuritySanitizer.limpiarTexto(
                request.getObservacionAnulacion(), 300
        );

        if (motivo == null || motivo.isEmpty()) {
            throw new BusinessRuleException(
                    "Debe proporcionar el motivo de la anulación."
            );
        }

        // 2. Buscar con bloqueo transaccional
        LogisVales vale = valesRepository
                .buscarPorCodigoConBloqueo(codigo)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "No existe el vale con código: " + codigo
                        )
                );

        // 3. Comprobar estado del registro
        if (!Boolean.TRUE.equals(vale.getEstado())) {
            throw new BusinessRuleException(
                    "El vale '" + codigo
                    + "' está inactivo y no puede anularse."
            );
        }

        Integer estadoAnterior = vale.getEstadoVale();

        if (estadoAnterior == null) {
            throw new BusinessRuleException(
                    "El vale no tiene un estado válido."
            );
        }

        // 4. Comprobar anulación anterior
        if (estadoAnterior == ESTADO_ANULADO) {
            throw new BusinessRuleException(
                    "El vale '" + codigo
                    + "' ya se encuentra ANULADO."
            );
        }

        // 5. Permitir solo EMITIDO o AUTORIZADO
        if (estadoAnterior != ESTADO_EMITIDO
                && estadoAnterior != ESTADO_AUTORIZADO) {

            throw new BusinessRuleException(
                    "No se puede anular el vale '" + codigo
                    + "'. Estado actual: "
                    + describirEstado(estadoAnterior)
                    + ". Solo se permite anular vales "
                    + "EMITIDOS o AUTORIZADOS."
            );
        }

        // 6. Impedir anulación de vales facturados
        if (vale.getCodigoFactura() != null) {
            throw new BusinessRuleException(
                    "El vale '" + codigo
                    + "' tiene una factura asociada "
                    + "y no puede anularse."
            );
        }

        // 7. Comprobar que no tenga consumo
        if (vale.getFechaConsumo() != null
                || vale.getCantidadConsumida() != null
                || vale.getImporte() != null
                || vale.getPrecioReal() != null
                || vale.getTicket() != null
                || Boolean.TRUE.equals(
                        vale.getEstadoComprobante())) {

            throw new BusinessRuleException(
                    "El vale '" + codigo
                    + "' tiene información de consumo "
                    + "o comprobante registrada. "
                    + "No puede anularse."
            );
        }

        // 8. Registrar fecha y motivo
        LocalDateTime fechaAnulacion = LocalDateTime.now();

        vale.setObservacionAnulacion(motivo);
        vale.setFechaAnulacion(fechaAnulacion);

        // 9. Cambiar al estado ANULADO
        vale.setEstadoVale(ESTADO_ANULADO);

        // No se modifica estado (booleano).
        // estado_vale = 4 identifica la anulación.
        // Se conservan los datos originales del vale.

        // 10. Guardar en PostgreSQL
        LogisVales guardado =
                valesRepository.saveAndFlush(vale);

        auditoriaService.registrar(
                guardado.getUsuarioAutoriza() != null ? guardado.getUsuarioAutoriza() : guardado.getCodTrabajador(),
                null,
                "JEFE",
                "ANULAR_VALE",
                "VALE",
                guardado.getCodigoVale(),
                "Vale anulado · Motivo: " + guardado.getObservacionAnulacion()
        );

        realtimeEventService.publicarEventoVale(
                "ANULADO",
                guardado.getCodigoVale(),
                4,
                "Supervisión",
                "Vale #" + guardado.getCodigoVale() + " anulado (" + guardado.getObservacionAnulacion() + ")"
        );

        // 11. Construir respuesta
        return new AnularValeResponse(
                "Vale anulado correctamente",
                guardado.getCodigoVale(),
                estadoAnterior,
                guardado.getEstadoVale(),
                "ANULADO",
                guardado.getObservacionAnulacion(),
                guardado.getFechaAnulacion()
        );
    }

    /**
     * Normaliza cadenas recibidas.
     */
    private String limpiar(String texto) {
        return texto == null ? "" : texto.trim();
    }

    /**
     * Descripción de los estados del vale.
     */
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
