
package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.AsociarFacturaRequest;
import com.servicios.abastecimiento.dto.AsociarFacturaResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.realtime.RealtimeEventService;
import com.servicios.abastecimiento.repository.LogisValesRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class ValesFacturaService {

    private final LogisValesRepository logisValesRepository;
    private final AuditoriaService auditoriaService;
    private final RealtimeEventService realtimeEventService;

    public ValesFacturaService(
            LogisValesRepository logisValesRepository,
            AuditoriaService auditoriaService,
            RealtimeEventService realtimeEventService) {

        this.logisValesRepository = logisValesRepository;
        this.auditoriaService = auditoriaService;
        this.realtimeEventService = realtimeEventService;
    }

    /**
     * Asocia una factura comercial a uno o varios
     * vales que ya fueron utilizados.
     *
     * Reglas:
     * - El código de factura debe ser válido.
     * - Debe proporcionarse al menos un vale.
     * - No se permiten códigos de vale duplicados.
     * - Los vales deben encontrarse en estado 3 (USADO).
     * - Los vales deben estar activos.
     * - Ningún vale puede tener otra factura asociada.
     * - Todos los vales deben pertenecer al mismo proveedor.
     * - Cada vale debe tener un importe válido.
     *
     * La operación es transaccional.
     */
    @Transactional
    public AsociarFacturaResponse asociarFactura(
            AsociarFacturaRequest request) {

        // 1. Validar solicitud
        if (request == null) {
            throw new BusinessRuleException(
                    "La solicitud de facturación es obligatoria."
            );
        }

        Integer codigoFactura = request.getCodigoFactura();

        if (codigoFactura == null || codigoFactura <= 0) {
            throw new BusinessRuleException(
                    "Debe proporcionar un código de factura válido."
            );
        }

        if (request.getCodigosVales() == null
                || request.getCodigosVales().isEmpty()) {

            throw new BusinessRuleException(
                    "Debe proporcionar al menos un código de vale."
            );
        }

        // 2. Normalizar y validar códigos
        List<String> codigos = new ArrayList<>();
        Set<String> codigosUnicos = new HashSet<>();

        for (String codigoRaw : request.getCodigosVales()) {

            String codigo = normalizarCodigo(codigoRaw);

            if (codigo.isEmpty()) {
                throw new BusinessRuleException(
                        "Los códigos de vale no pueden estar vacíos."
                );
            }

            if (!codigosUnicos.add(codigo)) {
                throw new BusinessRuleException(
                        "El vale '" + codigo
                                + "' está repetido en la solicitud."
                );
            }

            codigos.add(codigo);
        }

        // Orden estable para reducir riesgo de interbloqueos
        codigos.sort(String::compareTo);

        // 3. Preparar asociación
        List<LogisVales> valesParaAsociar = new ArrayList<>();

        BigDecimal totalFacturado = BigDecimal.ZERO;
        String proveedorComun = null;

        // 4. Validar cada vale
        for (String codigo : codigos) {

            // Bloquear el registro durante la transacción
            LogisVales vale = logisValesRepository
                    .buscarPorCodigoConBloqueo(codigo)
                    .orElseThrow(() ->
                            new ResourceNotFoundException(
                                    "No se encontró el vale con código: "
                                            + codigo
                            )
                    );

            // 4.1. Verificar estado activo
            if (!Boolean.TRUE.equals(vale.getEstado())) {
                throw new BusinessRuleException(
                        "El vale '" + codigo
                                + "' no se encuentra activo."
                );
            }

            // 4.2. Verificar estado de consumo
            if (!Integer.valueOf(3).equals(vale.getEstadoVale())) {

                throw new BusinessRuleException(
                        "El vale '" + codigo
                                + "' no puede asociarse a la factura. "
                                + "Estado actual: "
                                + describirEstado(vale.getEstadoVale())
                                + ". Solo se permiten vales en estado 3 (USADO)."
                );
            }

            // 4.3. Evitar facturación duplicada
            if (vale.getCodigoFactura() != null) {

                throw new BusinessRuleException(
                        "El vale '" + codigo
                                + "' ya está asociado a la factura N° "
                                + vale.getCodigoFactura()
                );
            }

            // 4.4. Validar proveedor
            String proveedor = vale.getCodProveedor();

            if (proveedor == null || proveedor.isBlank()) {
                throw new BusinessRuleException(
                        "El vale '" + codigo
                                + "' no tiene un proveedor válido."
                );
            }

            if (proveedorComun == null) {

                proveedorComun = proveedor;

            } else if (!proveedorComun.equals(proveedor)) {

                throw new BusinessRuleException(
                        "No es posible asociar vales de diferentes "
                                + "proveedores a una misma factura. "
                                + "Vale: " + codigo
                                + ", proveedor: " + proveedor
                                + ", proveedor esperado: " + proveedorComun
                );
            }

            // 4.5. Validar importe
            BigDecimal importe = vale.getImporte();

            if (importe == null
                    || importe.compareTo(BigDecimal.ZERO) <= 0) {

                throw new BusinessRuleException(
                        "El vale '" + codigo
                                + "' no tiene un importe válido para facturar."
                );
            }

            // 4.6. Acumular importe
            totalFacturado = totalFacturado.add(importe);

            // 4.7. Asociar factura
            vale.setCodigoFactura(codigoFactura);

            valesParaAsociar.add(vale);
        }

        // 5. Guardar cambios
        List<LogisVales> valesGuardados =
                logisValesRepository.saveAll(valesParaAsociar);

        auditoriaService.registrar(
                null,
                "Contabilidad",
                "CONTADOR",
                "ASOCIAR_FACTURA",
                "FACTURA",
                String.valueOf(codigoFactura),
                "Factura N° " + codigoFactura + " asociada a " + valesGuardados.size()
                        + " vale(s) · Total S/ " + totalFacturado
        );

        realtimeEventService.publicarEventoVale(
                "FACTURADO",
                codigos.get(0),
                3,
                "Contabilidad",
                "Factura #" + codigoFactura + " liquidada con " + valesGuardados.size()
                        + " vale(s) · Total S/ " + totalFacturado
        );

        // 6. Preparar respuesta
        String mensaje = String.format(
                "Factura N° %d asociada exitosamente a %d vale(s). "
                        + "Monto total: S/ %.2f",
                codigoFactura,
                valesGuardados.size(),
                totalFacturado
        );

        return new AsociarFacturaResponse(
                mensaje,
                codigoFactura,
                valesGuardados.size(),
                totalFacturado,
                codigos,
                valesGuardados
        );
    }

    /**
     * Asocia una factura a un único vale.
     */
    @Transactional
    public AsociarFacturaResponse asociarFacturaIndividual(
            String codigoVale,
            Integer codigoFactura) {

        String codigo = normalizarCodigo(codigoVale);

        if (codigo.isEmpty()) {
            throw new BusinessRuleException(
                    "Debe indicar un código de vale válido."
            );
        }

        AsociarFacturaRequest request =
                new AsociarFacturaRequest(
                        codigoFactura,
                        List.of(codigo)
                );

        return asociarFactura(request);
    }

    /**
     * Desasocia una factura previamente registrada.
     *
     * No elimina el vale ni modifica su estado.
     */
    @Transactional
    public LogisVales desasociarFactura(String codigoVale) {

        String codigo = normalizarCodigo(codigoVale);

        if (codigo.isEmpty()) {
            throw new BusinessRuleException(
                    "Debe indicar un código de vale."
            );
        }

        LogisVales vale = logisValesRepository
                .buscarPorCodigoConBloqueo(codigo)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "No se encontró el vale con código: "
                                        + codigo
                        )
                );

        if (vale.getCodigoFactura() == null) {
            throw new BusinessRuleException(
                    "El vale '" + codigo
                            + "' no tiene una factura asociada."
            );
        }

        Integer facturaAnterior = vale.getCodigoFactura();
        vale.setCodigoFactura(null);

        LogisVales guardado = logisValesRepository.save(vale);
        auditoriaService.registrar(
                null,
                "Contabilidad",
                "CONTADOR",
                "DESASOCIAR_FACTURA",
                "VALE",
                codigo,
                "Factura N° " + facturaAnterior + " desasociada del vale " + codigo
        );
        return guardado;
    }

    /**
     * Lista los vales asociados a una factura.
     */
    @Transactional(readOnly = true)
    public List<LogisVales> listarPorFactura(
            Integer codigoFactura) {

        if (codigoFactura == null || codigoFactura <= 0) {
            throw new BusinessRuleException(
                    "El código de factura no es válido."
            );
        }

        return logisValesRepository
                .findByCodigoFactura(codigoFactura);
    }

    /**
     * Lista vales usados que aún no tienen factura.
     */
    @Transactional(readOnly = true)
    public List<LogisVales> listarPendientesDeFacturar() {

        return logisValesRepository
                .findByEstadoValeAndCodigoFacturaIsNull(3)
                .stream()
                .filter(vale ->
                        Boolean.TRUE.equals(vale.getEstado())
                )
                .toList();
    }

    /**
     * Lista todos los vales registrados.
     */
    @Transactional(readOnly = true)
    public List<LogisVales> listarTodos() {

        return logisValesRepository.findAll();
    }

    /**
     * Busca un vale por su código.
     */
    @Transactional(readOnly = true)
    public LogisVales obtenerPorCodigo(String codigoVale) {

        String codigo = normalizarCodigo(codigoVale);

        if (codigo.isEmpty()) {
            throw new BusinessRuleException(
                    "Debe indicar un código de vale."
            );
        }

        return logisValesRepository
                .findById(codigo)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "No se encontró el vale con código: "
                                        + codigo
                        )
                );
    }

    /**
     * Normaliza el código de vale.
     */
    private String normalizarCodigo(String codigo) {

        return codigo == null ? "" : codigo.trim();
    }

    /**
     * Describe los estados definidos para los vales.
     */
    private String describirEstado(Integer estado) {

        if (estado == null) {
            return "Desconocido";
        }

        return switch (estado) {
            case 0 -> "0 - Emitido";
            case 1 -> "1 - Autorizado";
            case 3 -> "3 - Usado";
            case 4 -> "4 - Anulado";
            default -> estado + " - No estándar";
        };
    }
}
