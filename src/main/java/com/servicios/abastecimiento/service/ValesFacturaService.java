package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.AsociarFacturaRequest;
import com.servicios.abastecimiento.dto.AsociarFacturaResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.repository.LogisValesRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
public class ValesFacturaService {

    private final LogisValesRepository logisValesRepository;

    public ValesFacturaService(LogisValesRepository logisValesRepository) {
        this.logisValesRepository = logisValesRepository;
    }

    /**
     * Asocia masivamente una factura comercial a una lista de vales consumidos.
     */
    @Transactional
    public AsociarFacturaResponse asociarFactura(AsociarFacturaRequest request) {
        if (request.getCodigosVales() == null || request.getCodigosVales().isEmpty()) {
            throw new BusinessRuleException("Debe proporcionar al menos un código de vale para asociar.");
        }

        List<LogisVales> valesParaAsociar = new ArrayList<>();
        List<String> codigosExitosos = new ArrayList<>();
        BigDecimal totalFacturado = BigDecimal.ZERO;
        String proveedorComun = null;

        for (String codigoRaw : request.getCodigosVales()) {
            String codigo = codigoRaw != null ? codigoRaw.trim() : "";
            
            // 1. Validar existencia del vale
            LogisVales vale = logisValesRepository.findById(codigo)
                    .orElseThrow(() -> new ResourceNotFoundException("No se encontró el vale con código: " + codigo));

            // 2. Validar que el vale esté en estado 3 (Usado / Atendido en el grifo)
            if (vale.getEstadoVale() == null || vale.getEstadoVale() != 3) {
                String descEstado = describirEstado(vale.getEstadoVale());
                throw new BusinessRuleException(String.format(
                        "El vale '%s' no puede asociarse a la factura porque se encuentra en estado '%s'. " +
                        "Regla de negocio: Solo es posible facturar vales que hayan sido consumidos en el grifo (Estado 3: Usado/Atendido).",
                        codigo, descEstado
                ));
            }

            // 3. Validar que no haya sido facturado previamente
            if (vale.getCodigoFactura() != null) {
                throw new BusinessRuleException(String.format(
                        "El vale '%s' ya está asociado y liquidado con la Factura N° %d. No se permite duplicar facturas.",
                        codigo, vale.getCodigoFactura()
                ));
            }

            // 4. Validar consistencia de proveedor (todos los vales deben ser de la misma estación/grifo)
            if (proveedorComun == null) {
                proveedorComun = vale.getCodProveedor();
            } else if (!proveedorComun.equals(vale.getCodProveedor())) {
                throw new BusinessRuleException(String.format(
                        "Conflicto de proveedor: El vale '%s' pertenece al proveedor RUC '%s', pero los otros vales pertenecen al proveedor RUC '%s'. " +
                        "Una factura comercial solo puede asociar vales de un mismo proveedor.",
                        codigo, vale.getCodProveedor(), proveedorComun
                ));
            }

            // Asignar factura
            vale.setCodigoFactura(request.getCodigoFactura());
            valesParaAsociar.add(vale);
            codigosExitosos.add(codigo);

            if (vale.getImporte() != null) {
                totalFacturado = totalFacturado.add(vale.getImporte());
            }
        }

        // Guardar todos los cambios atómicamente en PostgreSQL
        List<LogisVales> valesGuardados = logisValesRepository.saveAll(valesParaAsociar);

        String mensaje = String.format("Factura N° %d asociada exitosamente a %d vale(s) por un monto total de S/. %.2f",
                request.getCodigoFactura(), valesGuardados.size(), totalFacturado);

        return new AsociarFacturaResponse(
                mensaje,
                request.getCodigoFactura(),
                valesGuardados.size(),
                totalFacturado,
                codigosExitosos,
                valesGuardados
        );
    }

    /**
     * Asocia una factura a un solo vale individual por URL.
     */
    @Transactional
    public AsociarFacturaResponse asociarFacturaIndividual(String codigoVale, Integer codigoFactura) {
        AsociarFacturaRequest request = new AsociarFacturaRequest(codigoFactura, List.of(codigoVale));
        return asociarFactura(request);
    }

    /**
     * Desasocia una factura de un vale (anula la vinculación previa).
     */
    @Transactional
    public LogisVales desasociarFactura(String codigoVale) {
        String codigo = codigoVale != null ? codigoVale.trim() : "";
        LogisVales vale = logisValesRepository.findById(codigo)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el vale con código: " + codigo));

        if (vale.getCodigoFactura() == null) {
            throw new BusinessRuleException("El vale '" + codigo + "' no tiene ninguna factura asociada para desvincular.");
        }

        vale.setCodigoFactura(null);
        return logisValesRepository.save(vale);
    }

    /**
     * Lista todos los vales que están vinculados a una factura específica.
     */
    @Transactional(readOnly = true)
    public List<LogisVales> listarPorFactura(Integer codigoFactura) {
        return logisValesRepository.findByCodigoFactura(codigoFactura);
    }

    /**
     * Lista los vales consumidos en el grifo que están esperando ser facturados.
     */
    @Transactional(readOnly = true)
    public List<LogisVales> listarPendientesDeFacturar() {
        return logisValesRepository.findByEstadoValeAndCodigoFacturaIsNull(3);
    }

    /**
     * Lista todos los vales registrados en el sistema.
     */
    @Transactional(readOnly = true)
    public List<LogisVales> listarTodos() {
        return logisValesRepository.findAll();
    }

    /**
     * Obtiene el detalle de un vale por su código.
     */
    @Transactional(readOnly = true)
    public LogisVales obtenerPorCodigo(String codigoVale) {
        String codigo = codigoVale != null ? codigoVale.trim() : "";
        return logisValesRepository.findById(codigo)
                .orElseThrow(() -> new ResourceNotFoundException("No se encontró el vale con código: " + codigo));
    }

    private String describirEstado(Integer estado) {
        if (estado == null) return "Desconocido";
        return switch (estado) {
            case 0 -> "0 - Emitido";
            case 1 -> "1 - Autorizado";
            case 3 -> "3 - Usado/Atendido";
            case 4 -> "4 - Anulado";
            default -> estado + " - No estándar";
        };
    }
}
