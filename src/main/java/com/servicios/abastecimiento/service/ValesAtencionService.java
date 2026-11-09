
package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.RegistrarAtencionRequest;
import com.servicios.abastecimiento.dto.RegistrarAtencionResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.repository.LogisValesRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

@Service
public class ValesAtencionService {

    private static final int ESTADO_AUTORIZADO = 1;
    private static final int ESTADO_USADO = 3;

    private final LogisValesRepository valesRepository;

    public ValesAtencionService(
            LogisValesRepository valesRepository) {

        this.valesRepository = valesRepository;
    }

    /**
     * Registra la atención de un vale autorizado.
     *
     * Reglas:
     * - Debe existir y estar activo.
     * - Debe encontrarse en estado 1.
     * - No debe tener factura asignada.
     * - La cantidad consumida debe ser positiva.
     * - No se puede superar la cantidad emitida.
     * - El precio real debe ser positivo.
     * - Se calcula automáticamente el importe.
     * - Se registran las fechas de atención.
     * - El estado cambia de 1 a 3.
     */
    @Transactional
    public RegistrarAtencionResponse registrarAtencion(
            RegistrarAtencionRequest request) {

        // 1. Verificar solicitud
        if (request == null) {
            throw new BusinessRuleException(
                    "Los datos de atención son obligatorios."
            );
        }

        String codigo = limpiar(request.getCodigoVale());

        if (codigo.isEmpty() || codigo.length() > 10) {
            throw new BusinessRuleException(
                    "Debe proporcionar un código de vale válido."
            );
        }

        // 2. Obtener el vale con bloqueo transaccional
        LogisVales vale = valesRepository
                .buscarPorCodigoConBloqueo(codigo)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "No existe el vale: " + codigo
                        )
                );

        // 3. Verificar que esté activo
        if (!Boolean.TRUE.equals(vale.getEstado())) {
            throw new BusinessRuleException(
                    "El vale '" + codigo
                    + "' se encuentra inactivo."
            );
        }

        Integer estadoAnterior = vale.getEstadoVale();

        // 4. Impedir atención repetida
        if (Integer.valueOf(ESTADO_USADO)
                .equals(estadoAnterior)) {

            throw new BusinessRuleException(
                    "El vale '" + codigo
                    + "' ya fue atendido anteriormente."
            );
        }

        // 5. Comprobar autorización
        if (!Integer.valueOf(ESTADO_AUTORIZADO)
                .equals(estadoAnterior)) {

            throw new BusinessRuleException(
                    "El vale '" + codigo
                    + "' debe estar AUTORIZADO (estado 1). "
                    + "Estado actual: "
                    + describirEstado(estadoAnterior)
            );
        }

        // 6. No atender vales con factura previa
        if (vale.getCodigoFactura() != null) {
            throw new BusinessRuleException(
                    "El vale ya tiene una factura asociada."
            );
        }

        // 7. Validar cantidad de consumo
        BigDecimal cantidadEmitida = vale.getCantidadEmitida();
        BigDecimal cantidadConsumida =
                request.getCantidadConsumida();

        if (cantidadEmitida == null
                || cantidadEmitida.compareTo(
                        BigDecimal.ZERO) <= 0) {

            throw new BusinessRuleException(
                    "El vale no tiene una cantidad emitida válida."
            );
        }

        validarDecimalPositivo(
                cantidadConsumida,
                "Cantidad consumida"
        );

        if (cantidadConsumida.compareTo(cantidadEmitida) > 0) {
            throw new BusinessRuleException(
                    "La cantidad consumida ("
                    + cantidadConsumida
                    + ") no puede superar la cantidad emitida ("
                    + cantidadEmitida + ")."
            );
        }

        // 8. Validar precio real
        BigDecimal precioReal = request.getPrecioReal();

        validarDecimalPositivo(
                precioReal,
                "Precio real"
        );

        // 9. Calcular importe
        BigDecimal importe = cantidadConsumida
                .multiply(precioReal)
                .setScale(2, RoundingMode.HALF_UP);

        if (importe.precision() - importe.scale() > 12) {
            throw new BusinessRuleException(
                    "El importe calculado supera "
                    + "el tamaño permitido por PostgreSQL."
            );
        }

        // 10. Validar ticket opcional
        String ticket = limpiar(request.getTicket());

        if (ticket.length() > 15) {
            throw new BusinessRuleException(
                    "El ticket no puede superar 15 caracteres."
            );
        }

        boolean tieneTicket = !ticket.isEmpty();

        // 11. Registrar fecha de la operación
        LocalDateTime fechaAtencion = LocalDateTime.now();

        // 12. Actualizar datos del vale
        vale.setCantidadConsumida(cantidadConsumida);
        vale.setPrecioReal(precioReal);
        vale.setImporte(importe);

        vale.setTicket(tieneTicket ? ticket : null);
        vale.setEstadoComprobante(tieneTicket);

        vale.setFechaConsumo(fechaAtencion);
        vale.setFechaOperacionAutorizacion(fechaAtencion);

        // 13. Cambiar estado a USADO
        vale.setEstadoVale(ESTADO_USADO);

        // No se modifican:
        // codigoVale, fechaEmision, cantidadEmitida,
        // precio, proveedor, contrato ni codigoFactura.

        // 14. Guardar de forma transaccional
        LogisVales guardado =
                valesRepository.saveAndFlush(vale);

        // 15. Construir respuesta
        return new RegistrarAtencionResponse(
                "Atención registrada correctamente",
                guardado.getCodigoVale(),
                estadoAnterior,
                guardado.getEstadoVale(),
                guardado.getCantidadEmitida(),
                guardado.getCantidadConsumida(),
                guardado.getPrecioReal(),
                guardado.getImporte(),
                guardado.getTicket(),
                guardado.getEstadoComprobante(),
                guardado.getFechaConsumo(),
                guardado.getFechaOperacionAutorizacion()
        );
    }

    private String limpiar(String texto) {
        return texto == null ? "" : texto.trim();
    }

    private void validarDecimalPositivo(
            BigDecimal valor,
            String nombreCampo) {

        if (valor == null
                || valor.compareTo(BigDecimal.ZERO) <= 0) {

            throw new BusinessRuleException(
                    nombreCampo + " debe ser mayor que cero."
            );
        }

        if (valor.scale() > 2) {
            throw new BusinessRuleException(
                    nombreCampo
                    + " admite como máximo dos decimales."
            );
        }

        if (valor.precision() - valor.scale() > 12) {
            throw new BusinessRuleException(
                    nombreCampo
                    + " supera el tamaño permitido."
            );
        }
    }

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
