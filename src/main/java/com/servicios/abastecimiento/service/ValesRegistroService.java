package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.RegistroValeRequest;
import com.servicios.abastecimiento.dto.RegistroValeResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.CentroCosto;
import com.servicios.abastecimiento.model.Localidad;
import com.servicios.abastecimiento.model.LogisContratoVale;
import com.servicios.abastecimiento.model.LogisUnidadMaquinaria;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.model.Proveedor;
import com.servicios.abastecimiento.model.Suministro;
import com.servicios.abastecimiento.model.Trabajador;
import com.servicios.abastecimiento.model.Zonal;
import com.servicios.abastecimiento.realtime.RealtimeEventService;
import com.servicios.abastecimiento.repository.LogisValesRepository;
import com.servicios.abastecimiento.security.SecuritySanitizer;

import jakarta.persistence.EntityManager;
import jakarta.validation.Valid;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;

@Service
@Validated
public class ValesRegistroService {

    private static final String CARGO_CHOFER = "CHOFER";

    private final LogisValesRepository valesRepository;
    private final EntityManager entityManager;
    private final JdbcTemplate jdbcTemplate;
    private final AuditoriaService auditoriaService;
    private final RealtimeEventService realtimeEventService;

    public ValesRegistroService(
            LogisValesRepository valesRepository,
            EntityManager entityManager,
            JdbcTemplate jdbcTemplate,
            AuditoriaService auditoriaService,
            RealtimeEventService realtimeEventService) {

        this.valesRepository = valesRepository;
        this.entityManager = entityManager;
        this.jdbcTemplate = jdbcTemplate;
        this.auditoriaService = auditoriaService;
        this.realtimeEventService = realtimeEventService;
    }

    @Transactional
    public RegistroValeResponse registrarVale(
            @Valid RegistroValeRequest request) {

        if (request == null) {
            throw new BusinessRuleException(
                    "Los datos del vale son obligatorios."
            );
        }

        // 1. Normalizar datos recibidos (1 solo grifo y 1 solo combustible por vale)
        String codZonal = limpiar(request.getCodZonal());
        String codLocalidad = limpiar(request.getCodLocalidad());
        String codProveedor = limpiar(request.getCodProveedor());
        String codTrabajador = limpiar(request.getCodTrabajador());
        String idSuministro = limpiar(request.getIdSuministro());
        String codCentroCosto = limpiar(request.getCodCentrocosto());
        String nroContrato = limpiar(request.getNroContrato());

        if (nroContrato.isEmpty()
                || nroContrato.equalsIgnoreCase("S/C")) {
            nroContrato = null;
        }

        // 2. Validar datos básicos
        if (codZonal.isEmpty()
                || codLocalidad.isEmpty()
                || codProveedor.isEmpty()
                || codTrabajador.isEmpty()
                || idSuministro.isEmpty()
                || codCentroCosto.isEmpty()) {

            throw new BusinessRuleException(
                    "Faltan campos obligatorios del vale."
            );
        }

        validarLongitud(codZonal, 2, "Zonal");
        validarLongitud(codLocalidad, 2, "Localidad");
        validarLongitud(codProveedor, 11, "Proveedor");
        validarLongitud(codTrabajador, 8, "Trabajador");
        validarLongitud(idSuministro, 15, "Suministro");
        validarLongitud(codCentroCosto, 15, "Centro de costo");

        if (codProveedor.length() != 11
                || !codProveedor.matches("\\d{11}")) {
            throw new BusinessRuleException(
                    "El RUC debe contener 11 dígitos."
            );
        }

        if (codTrabajador.length() != 8
                || !codTrabajador.matches("\\d{8}")) {
            throw new BusinessRuleException(
                    "El DNI debe contener 8 dígitos."
            );
        }

        if (nroContrato != null) {
            validarLongitud(
                    nroContrato, 10, "Número de contrato"
            );
        }

        if (request.getCodigoUnidad() == null
                || request.getCodigoUnidad() <= 0) {
            throw new BusinessRuleException(
                    "Debe seleccionar una unidad móvil válida."
            );
        }

        validarMonto(
                request.getCantidadEmitida(),
                "Cantidad emitida"
        );

        // 3. Verificar zonal
        Zonal zonal = entityManager.find(
                Zonal.class, codZonal
        );

        if (zonal == null) {
            throw new ResourceNotFoundException(
                    "No existe la zonal: " + codZonal
            );
        }

        // 4. Verificar localidad
        Localidad localidad = entityManager.find(
                Localidad.class, codLocalidad
        );

        if (localidad == null) {
            throw new ResourceNotFoundException(
                    "No existe la localidad: " + codLocalidad
            );
        }

        if (!codZonal.equals(localidad.getIdZona())) {
            throw new BusinessRuleException(
                    "La localidad seleccionada no pertenece "
                    + "a la zonal indicada."
            );
        }

        // 5. Verificar proveedor (un vale es para un solo grifo)
        Proveedor proveedor = entityManager.find(
                Proveedor.class, codProveedor
        );

        if (proveedor == null) {
            throw new ResourceNotFoundException(
                    "No existe el proveedor RUC: "
                    + codProveedor
            );
        }

        // 6. Verificar trabajador y regla de cargo: Solo un Chofer Operativo genera el vale
        Trabajador trabajador = entityManager.find(
                Trabajador.class, codTrabajador
        );

        if (trabajador == null) {
            throw new ResourceNotFoundException(
                    "No existe el trabajador DNI: "
                    + codTrabajador
            );
        }

        if (Boolean.FALSE.equals(
                trabajador.getCodEstado())) {
            throw new BusinessRuleException(
                    "El trabajador se encuentra inactivo."
            );
        }

        if (!CARGO_CHOFER.equalsIgnoreCase(trabajador.getCodCargo())) {
            throw new BusinessRuleException(
                    "El trabajador con DNI '" + codTrabajador
                    + "' tiene el cargo '" + trabajador.getCodCargo()
                    + "'. Regla de negocio: Solo un Chofer Operativo (cargo CHOFER) puede generar un vale."
            );
        }

        // 7. Verificar suministro (un vale es para un solo combustible del catálogo)
        Suministro suministro = entityManager.find(
                Suministro.class, idSuministro
        );

        if (suministro == null) {
            throw new ResourceNotFoundException(
                    "No existe el suministro de combustible: "
                    + idSuministro
            );
        }

        if (Boolean.FALSE.equals(suministro.getEstado())) {
            throw new BusinessRuleException(
                    "El suministro '" + idSuministro + "' se encuentra inactivo."
            );
        }

        // 8. Verificar centro de costo
        CentroCosto centroCosto = entityManager.find(
                CentroCosto.class, codCentroCosto
        );

        if (centroCosto == null) {
            throw new ResourceNotFoundException(
                    "No existe el centro de costo: "
                    + codCentroCosto
            );
        }

        // 9. Verificar unidad móvil
        LogisUnidadMaquinaria unidad = entityManager.find(
                LogisUnidadMaquinaria.class,
                request.getCodigoUnidad()
        );

        if (unidad == null) {
            throw new ResourceNotFoundException(
                    "No existe la unidad móvil: "
                    + request.getCodigoUnidad()
            );
        }

        // 10. Determinar el precio según el contrato o la lista de precios del suministro
        BigDecimal precioAplicado;

        if (nroContrato != null) {

            LogisContratoVale contrato = entityManager.find(
                    LogisContratoVale.class,
                    nroContrato
            );

            if (contrato == null) {
                throw new ResourceNotFoundException(
                        "No existe el contrato: "
                        + nroContrato
                );
            }

            if (!codProveedor.equals(contrato.getRuc())) {
                throw new BusinessRuleException(
                        "El contrato no pertenece al "
                        + "proveedor seleccionado."
                );
            }

            if (Boolean.FALSE.equals(
                    contrato.getEstado())) {
                throw new BusinessRuleException(
                        "El contrato se encuentra inactivo."
                );
            }

            LocalDate hoy = LocalDate.now();
            if (contrato.getFechaInicio() != null && hoy.isBefore(contrato.getFechaInicio())) {
                throw new BusinessRuleException(
                        "El contrato '" + nroContrato + "' aún no inicia su vigencia."
                );
            }
            if (contrato.getFechaFin() != null && hoy.isAfter(contrato.getFechaFin())) {
                throw new BusinessRuleException(
                        "El contrato '" + nroContrato + "' se encuentra vencido."
                );
            }

            // Obtener el precio pactado en el contrato para este combustible
            BigDecimal precioContrato = obtenerPrecioContrato(nroContrato, idSuministro);

            if (request.getPrecio() != null
                    && request.getPrecio().compareTo(precioContrato) != 0) {
                throw new BusinessRuleException(
                        "El precio del contrato '" + nroContrato
                        + "' para el suministro '" + idSuministro
                        + "' es S/ " + precioContrato
                        + ". Regla de negocio: El precio se toma del contrato y no puede alterarse manualmente."
                );
            }

            precioAplicado = precioContrato;

        } else {
            // Sin contrato (S/C): se toma de la lista de precios del suministro
            if (request.getPrecio() != null) {
                validarMonto(request.getPrecio(), "Precio");
                precioAplicado = request.getPrecio();
            } else {
                precioAplicado = suministro.getPrecioReferencial();
            }
        }

        validarMonto(precioAplicado, "Precio");

        // 11. Obtener fecha y correlativo
        LocalDateTime fechaEmision = LocalDateTime.now();
        String codigoVale = generarCodigoVale(
                YearMonth.from(fechaEmision)
        );

        // 12. Construir el vale
        LogisVales vale = new LogisVales();

        vale.setCodigoVale(codigoVale);
        vale.setCodZonal(codZonal);
        vale.setCodLocalidad(codLocalidad);
        vale.setCodProveedor(codProveedor);
        vale.setNroContrato(nroContrato);
        vale.setCodTrabajador(codTrabajador);
        vale.setUsuario(codTrabajador);
        vale.setFechaEmision(fechaEmision);
        vale.setIdSuministro(idSuministro);
        vale.setCantidadEmitida(
                request.getCantidadEmitida()
        );
        vale.setPrecio(precioAplicado);
        vale.setCodCentrocosto(codCentroCosto);
        vale.setCodigoUnidad(
                request.getCodigoUnidad()
        );
        vale.setObservacion(SecuritySanitizer.limpiarTexto(request.getObservacion(), 300));

        String firmaChofer = SecuritySanitizer.validarImagenBase64(
                request.getFirmaChofer(), 350_000, "firma del chofer"
        );
        if (firmaChofer != null) {
            vale.setFirmaChofer(firmaChofer);
        }

        // Estado inicial del documento: EMITIDO (0)
        vale.setEstadoVale(0);
        vale.setEstado(true);
        vale.setEstadoComprobante(false);

        vale.setUsuarioAutoriza(null);
        vale.setFechaAutorizacion(null);
        vale.setCodigoFactura(null);
        vale.setFechaConsumo(null);
        vale.setCantidadConsumida(null);
        vale.setPrecioReal(null);
        vale.setImporte(null);
        vale.setTicket(null);

        // 13. Guardar en PostgreSQL
        LogisVales guardado =
                valesRepository.saveAndFlush(vale);

        auditoriaService.registrar(
                guardado.getCodTrabajador(),
                null,
                "CHOFER",
                "EMITIR_VALE",
                "VALE",
                guardado.getCodigoVale(),
                "Vale emitido · " + guardado.getIdSuministro() + " · " + guardado.getCantidadEmitida()
                        + " gal a S/ " + guardado.getPrecio() + " · Grifo " + guardado.getCodProveedor()
        );

        realtimeEventService.publicarEventoVale(
                "EMITIDO",
                guardado.getCodigoVale(),
                0,
                "Chofer DNI " + guardado.getCodTrabajador(),
                "Nuevo vale #" + guardado.getCodigoVale() + " emitido (" + guardado.getCantidadEmitida() + " gal " + guardado.getIdSuministro() + ")"
        );

        // 14. Responder al cliente
        return new RegistroValeResponse(
                "Vale registrado correctamente",
                guardado.getCodigoVale(),
                guardado.getEstadoVale(),
                guardado.getFechaEmision(),
                guardado.getCantidadEmitida(),
                guardado.getPrecio()
        );
    }

    private BigDecimal obtenerPrecioContrato(String codContrato, String idSuministro) {
        try {
            BigDecimal precio = jdbcTemplate.queryForObject(
                    """
                    SELECT precio_contrato
                    FROM logis_contrato_detalle
                    WHERE TRIM(cod_contrato) = TRIM(?)
                      AND TRIM(id_suministro) = TRIM(?)
                      AND estado IS TRUE
                    """,
                    BigDecimal.class,
                    codContrato,
                    idSuministro
            );
            if (precio == null || precio.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException(
                        "El contrato '" + codContrato + "' no tiene un precio válido para el suministro '" + idSuministro + "'."
                );
            }
            return precio;
        } catch (EmptyResultDataAccessException ex) {
            throw new BusinessRuleException(
                    "El contrato '" + codContrato
                    + "' no incluye el suministro '" + idSuministro
                    + "' en su lista de precios pactados."
            );
        }
    }

    private String generarCodigoVale(YearMonth periodo) {

        int anio = periodo.getYear();

        jdbcTemplate.execute(
                (ConnectionCallback<Void>) connection -> {

                    try (var statement =
                            connection.prepareStatement(
                                "SELECT pg_advisory_xact_lock(72401, ?)"
                            )) {

                        statement.setInt(1, anio);
                        statement.execute();
                    }

                    return null;
                }
        );

        Integer ultimo = jdbcTemplate.queryForObject(
                """
                SELECT COALESCE(
                    MAX(RIGHT(codigo_vale, 4)::INTEGER),
                    0
                )
                FROM logis_vales
                WHERE LEFT(codigo_vale, 4) = ?
                  AND codigo_vale ~ '^[0-9]{10}$'
                """,
                Integer.class,
                String.valueOf(anio)
        );

        int siguiente = (ultimo == null ? 0 : ultimo) + 1;

        if (siguiente > 9999) {
            throw new BusinessRuleException(
                    "Se alcanzó el límite anual de "
                    + "9999 vales para el año " + anio
            );
        }

        return String.format(
                "%04d%02d%04d",
                anio,
                periodo.getMonthValue(),
                siguiente
        );
    }

    private String limpiar(String valor) {
        return valor == null ? "" : valor.trim();
    }

    private void validarLongitud(
            String valor,
            int maximo,
            String campo) {

        if (valor.length() > maximo) {
            throw new BusinessRuleException(
                    campo + " supera " + maximo
                    + " caracteres."
            );
        }
    }

    private void validarMonto(
            BigDecimal valor,
            String campo) {

        if (valor == null
                || valor.compareTo(BigDecimal.ZERO) <= 0) {

            throw new BusinessRuleException(
                    campo + " debe ser mayor que cero."
            );
        }

        if (valor.scale() > 2) {
            throw new BusinessRuleException(
                    campo + " admite como máximo "
                    + "dos decimales."
            );
        }

        if (valor.precision() - valor.scale() > 12) {
            throw new BusinessRuleException(
                    campo + " supera el tamaño permitido."
            );
        }
    }
}
