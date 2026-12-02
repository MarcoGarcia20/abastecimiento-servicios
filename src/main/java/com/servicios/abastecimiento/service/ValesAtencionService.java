package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.RegistrarAtencionRequest;
import com.servicios.abastecimiento.dto.RegistrarAtencionResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.model.Suministro;
import com.servicios.abastecimiento.realtime.RealtimeEventService;
import com.servicios.abastecimiento.repository.LogisValesRepository;
import com.servicios.abastecimiento.security.SecuritySanitizer;

import jakarta.persistence.EntityManager;

import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.YearMonth;

@Service
public class ValesAtencionService {

    private static final int ESTADO_AUTORIZADO = 1;
    private static final int ESTADO_USADO = 3;

    private final LogisValesRepository valesRepository;
    private final JdbcTemplate jdbcTemplate;
    private final EntityManager entityManager;
    private final AuditoriaService auditoriaService;
    private final RealtimeEventService realtimeEventService;

    public ValesAtencionService(
            LogisValesRepository valesRepository,
            JdbcTemplate jdbcTemplate,
            EntityManager entityManager,
            AuditoriaService auditoriaService,
            RealtimeEventService realtimeEventService) {

        this.valesRepository = valesRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.entityManager = entityManager;
        this.auditoriaService = auditoriaService;
        this.realtimeEventService = realtimeEventService;
    }

    /**
     * Registra la atención de un vale autorizado.
     *
     * Reglas:
     * - Debe existir y estar activo.
     * - Debe encontrarse en estado 1 (AUTORIZADO).
     * - No se puede superar la cantidad emitida (autorizada).
     * - Si consume menos de lo autorizado (ej. 15 de 20 galones), ahí se cierra en estado 3 (USADO).
     * - El número de ticket lo genera automáticamente el sistema.
     * - Si tiene contrato, el precio se toma del contrato; si no, de la lista de precios del suministro.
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

        // 4. Impedir atención repetida (si consumió 15 de 20, el vale ya quedó cerrado en estado 3)
        if (Integer.valueOf(ESTADO_USADO)
                .equals(estadoAnterior)) {

            throw new BusinessRuleException(
                    "El vale '" + codigo
                    + "' ya fue atendido y cerrado anteriormente (Estado 3: USADO). No quedan galones disponibles para otra atención."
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

        // 7. Validar cantidad de consumo (No se puede usar más de lo autorizado)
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
                    "No se puede usar más de lo autorizado. La cantidad consumida ("
                    + cantidadConsumida
                    + " gal) supera la cantidad autorizada en el vale ("
                    + cantidadEmitida + " gal)."
            );
        }

        // 8. Resolver y validar precio real (del contrato o lista de precios)
        BigDecimal precioReal;

        if (vale.getNroContrato() != null && !vale.getNroContrato().isBlank()) {
            BigDecimal precioContrato = vale.getPrecio();
            if (request.getPrecioReal() != null
                    && request.getPrecioReal().compareTo(precioContrato) != 0) {
                throw new BusinessRuleException(
                        "El vale pertenece al contrato '" + vale.getNroContrato()
                        + "' con precio pactado de S/ " + precioContrato
                        + ". El precio se toma del contrato y no puede alterarse."
                );
            }
            precioReal = precioContrato;
        } else if (request.getPrecioReal() != null) {
            validarDecimalPositivo(request.getPrecioReal(), "Precio real");
            precioReal = request.getPrecioReal();
        } else {
            Suministro suministro = entityManager.find(Suministro.class, vale.getIdSuministro());
            precioReal = (suministro != null && suministro.getPrecioReferencial() != null)
                    ? suministro.getPrecioReferencial()
                    : vale.getPrecio();
        }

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

        // 9.5. Validar odómetro (kilometraje no puede retroceder para la misma unidad móvil)
        BigDecimal km = request.getKilometraje();
        if (km != null) {
            if (km.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException("El kilometraje del odómetro debe ser mayor que cero.");
            }
            BigDecimal maxPrevio = jdbcTemplate.queryForObject(
                    "SELECT COALESCE(MAX(kilometraje), 0) FROM logis_vales WHERE codigo_unidad = ? AND estado IS TRUE AND estado_vale = 3 AND kilometraje IS NOT NULL",
                    BigDecimal.class,
                    vale.getCodigoUnidad()
            );
            if (maxPrevio != null && maxPrevio.compareTo(BigDecimal.ZERO) > 0 && km.compareTo(maxPrevio) < 0) {
                throw new BusinessRuleException(
                        "Control de odómetro: el kilometraje ingresado (" + km
                        + " km) no puede ser menor al último registrado para la Unidad #"
                        + vale.getCodigoUnidad() + " (" + maxPrevio + " km)."
                );
            }
            vale.setKilometraje(km.setScale(1, RoundingMode.HALF_UP));
        }

        // 9.6. Validar evidencia fotográfica opcional (base64 data URL estricta anti-XSS)
        String foto = SecuritySanitizer.validarImagenBase64(
                request.getEvidenciaFoto(), 500_000, "evidencia fotográfica"
        );
        if (foto != null) {
            vale.setEvidenciaFoto(foto);
        }

        // 10. Generar automáticamente el número de ticket en el sistema
        LocalDateTime fechaAtencion = LocalDateTime.now();
        String ticketGenerado = generarTicket(YearMonth.from(fechaAtencion));

        // 11. Actualizar datos del vale y cerrarlo en estado 3 (USADO)
        vale.setCantidadConsumida(cantidadConsumida);
        vale.setPrecioReal(precioReal);
        vale.setImporte(importe);

        vale.setTicket(ticketGenerado);
        vale.setEstadoComprobante(true);

        vale.setFechaConsumo(fechaAtencion);
        vale.setFechaOperacionAutorizacion(fechaAtencion);

        // 12. Cambiar estado a USADO (3) - cierra definitivamente el vale
        vale.setEstadoVale(ESTADO_USADO);

        // 13. Guardar de forma transaccional
        LogisVales guardado =
                valesRepository.saveAndFlush(vale);

        auditoriaService.registrar(
                guardado.getCodTrabajador(),
                null,
                "OPERADOR",
                "ATENDER_VALE",
                "VALE",
                guardado.getCodigoVale(),
                "Despacho cerrado · Ticket " + guardado.getTicket() + " · " + guardado.getCantidadConsumida()
                        + " gal (S/ " + guardado.getImporte() + ")"
                        + (guardado.getKilometraje() != null ? " · Odómetro " + guardado.getKilometraje() + " km" : "")
        );

        realtimeEventService.publicarEventoVale(
                "DESPACHADO",
                guardado.getCodigoVale(),
                3,
                "Operador de Grifo",
                "Vale #" + guardado.getCodigoVale() + " despachado (" + guardado.getCantidadConsumida()
                        + " gal · S/ " + guardado.getImporte() + " · Ticket " + guardado.getTicket() + ")"
        );

        // 14. Construir respuesta
        return new RegistrarAtencionResponse(
                "Atención registrada y vale cerrado correctamente. Ticket generado: " + guardado.getTicket(),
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

    /**
     * Genera automáticamente el número de ticket con formato TCK-AAAA-NNNNN (14 caracteres).
     */
    private String generarTicket(YearMonth periodo) {
        int anio = periodo.getYear();

        jdbcTemplate.execute(
                (ConnectionCallback<Void>) connection -> {
                    try (var statement =
                            connection.prepareStatement(
                                "SELECT pg_advisory_xact_lock(72402, ?)"
                            )) {
                        statement.setInt(1, anio);
                        statement.execute();
                    }
                    return null;
                }
        );

        String prefijo = "TCK-" + anio + "-";

        Integer ultimo = jdbcTemplate.queryForObject(
                """
                SELECT COALESCE(
                    MAX(RIGHT(TRIM(ticket), 5)::INTEGER),
                    0
                )
                FROM logis_vales
                WHERE ticket LIKE ?
                  AND TRIM(ticket) ~ '^TCK-[0-9]{4}-[0-9]{5}$'
                """,
                Integer.class,
                prefijo + "%"
        );

        int siguiente = (ultimo == null ? 0 : ultimo) + 1;

        if (siguiente > 99999) {
            throw new BusinessRuleException(
                    "Se alcanzó el límite anual de 99999 tickets para el año " + anio
            );
        }

        return String.format("TCK-%04d-%05d", anio, siguiente);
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
            case 3 -> "3 - USADO";
            case 4 -> "4 - ANULADO";
            default -> estado + " - NO DEFINIDO";
        };
    }
}
