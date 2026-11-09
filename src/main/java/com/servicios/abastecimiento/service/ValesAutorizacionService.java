
package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.AutorizarValeRequest;
import com.servicios.abastecimiento.dto.AutorizarValeResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.repository.LogisValesRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ValesAutorizacionService {

    private static final int ESTADO_EMITIDO = 0;
    private static final int ESTADO_AUTORIZADO = 1;

    private final LogisValesRepository logisValesRepository;

    public ValesAutorizacionService(
            LogisValesRepository logisValesRepository) {

        this.logisValesRepository = logisValesRepository;
    }

    /**
     * Autoriza un vale de combustible.
     *
     * Reglas:
     * 1. El vale debe existir.
     * 2. El vale debe estar activo.
     * 3. Su estado actual debe ser 0 (EMITIDO).
     * 4. No debe haber sido autorizado anteriormente.
     * 5. No puede encontrarse anulado o consumido.
     *
     * Cambia el estado de 0 a 1.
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

        // 2. Buscar el vale con bloqueo transaccional
        LogisVales vale = logisValesRepository
                .buscarPorCodigoConBloqueo(codigoVale)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "No existe el vale con código: "
                                        + codigoVale
                        )
                );

        // 3. Verificar que se encuentre activo
        if (!Boolean.TRUE.equals(vale.getEstado())) {

            throw new BusinessRuleException(
                    "El vale '" + codigoVale
                            + "' no puede autorizarse porque está inactivo."
            );
        }

        // 4. Obtener estado actual
        Integer estadoAnterior = vale.getEstadoVale();

        if (estadoAnterior == null) {

            throw new BusinessRuleException(
                    "El vale '" + codigoVale
                            + "' no tiene un estado válido."
            );
        }

        // 5. Evitar autorización duplicada
        if (estadoAnterior.equals(ESTADO_AUTORIZADO)) {

            throw new BusinessRuleException(
                    "El vale '" + codigoVale
                            + "' ya se encuentra AUTORIZADO."
            );
        }

        // 6. Impedir autorización de vales anulados
        if (estadoAnterior.equals(4)) {

            throw new BusinessRuleException(
                    "El vale '" + codigoVale
                            + "' está ANULADO y no puede autorizarse."
            );
        }

        // 7. Validar transición permitida
        if (!estadoAnterior.equals(ESTADO_EMITIDO)) {

            throw new BusinessRuleException(
                    "No se puede autorizar el vale '"
                            + codigoVale
                            + "'. Estado actual: "
                            + describirEstado(estadoAnterior)
                            + ". Solo se autorizan vales EMITIDOS (0)."
            );
        }

        // 8. Actualizar estado
        vale.setEstadoVale(ESTADO_AUTORIZADO);

        // No modificamos fecha_emision,
        // fecha_consumo ni codigo_factura.
        // La fecha de emisión debe conservarse.

        // 9. Guardar cambios en PostgreSQL
        LogisVales valeGuardado =
                logisValesRepository.saveAndFlush(vale);

        // 10. Construir respuesta
        return new AutorizarValeResponse(
                "Vale autorizado correctamente",
                valeGuardado.getCodigoVale(),
                estadoAnterior,
                valeGuardado.getEstadoVale(),
                "AUTORIZADO",
                valeGuardado.getFechaEmision()
        );
    }

    /**
     * Describe el estado del vale.
     */
    private String describirEstado(Integer estado) {

        if (estado == null) {
            return "DESCONOCIDO";
        }

        return switch (estado) {
            case 0 -> "0 - EMITIDO";
            case 1 -> "1 - AUTORIZADO";
            case 2 -> "2 - CONSUMIDO";
            case 3 -> "3 - USADO";
            case 4 -> "4 - ANULADO";
            default -> estado + " - NO DEFINIDO";
        };
    }
}
