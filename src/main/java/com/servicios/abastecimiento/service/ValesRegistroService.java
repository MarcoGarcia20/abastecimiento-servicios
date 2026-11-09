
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
import com.servicios.abastecimiento.model.Trabajador;
import com.servicios.abastecimiento.model.Zonal;
import com.servicios.abastecimiento.repository.LogisValesRepository;

import jakarta.persistence.EntityManager;
import jakarta.validation.Valid;

import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.YearMonth;

@Service
@Validated
public class ValesRegistroService {

    private final LogisValesRepository valesRepository;
    private final EntityManager entityManager;
    private final JdbcTemplate jdbcTemplate;

    public ValesRegistroService(
            LogisValesRepository valesRepository,
            EntityManager entityManager,
            JdbcTemplate jdbcTemplate) {

        this.valesRepository = valesRepository;
        this.entityManager = entityManager;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public RegistroValeResponse registrarVale(
            @Valid RegistroValeRequest request) {

        if (request == null) {
            throw new BusinessRuleException(
                    "Los datos del vale son obligatorios."
            );
        }

        // 1. Normalizar datos recibidos
        String codZonal = limpiar(request.getCodZonal());
        String codLocalidad = limpiar(request.getCodLocalidad());
        String codProveedor = limpiar(request.getCodProveedor());
        String codTrabajador = limpiar(request.getCodTrabajador());
        String idSuministro = limpiar(request.getIdSuministro());
        String codCentroCosto = limpiar(request.getCodCentrocosto());
        String nroContrato = limpiar(request.getNroContrato());

        // El documento contempla contratos "S/C".
        // Como nrocontrato es FK, S/C se almacena como NULL.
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

        validarMonto(
                request.getPrecio(),
                "Precio"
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

        // 5. Verificar proveedor
        Proveedor proveedor = entityManager.find(
                Proveedor.class, codProveedor
        );

        if (proveedor == null) {
            throw new ResourceNotFoundException(
                    "No existe el proveedor RUC: "
                    + codProveedor
            );
        }

        // 6. Verificar trabajador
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

        // 7. Verificar centro de costo
        CentroCosto centroCosto = entityManager.find(
                CentroCosto.class, codCentroCosto
        );

        if (centroCosto == null) {
            throw new ResourceNotFoundException(
                    "No existe el centro de costo: "
                    + codCentroCosto
            );
        }

        // 8. Verificar unidad móvil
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

        // 9. Verificar contrato si fue proporcionado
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
        }

        // 10. Obtener fecha y correlativo
        LocalDateTime fechaEmision = LocalDateTime.now();
        String codigoVale = generarCodigoVale(
                YearMonth.from(fechaEmision)
        );

        // 11. Construir el vale
        LogisVales vale = new LogisVales();

        vale.setCodigoVale(codigoVale);
        vale.setCodZonal(codZonal);
        vale.setCodLocalidad(codLocalidad);
        vale.setCodProveedor(codProveedor);
        vale.setNroContrato(nroContrato);
        vale.setCodTrabajador(codTrabajador);
        vale.setFechaEmision(fechaEmision);
        vale.setIdSuministro(idSuministro);
        vale.setCantidadEmitida(
                request.getCantidadEmitida()
        );
        vale.setPrecio(request.getPrecio());
        vale.setCodCentrocosto(codCentroCosto);
        vale.setCodigoUnidad(
                request.getCodigoUnidad()
        );
        vale.setObservacion(request.getObservacion());

        // Estado inicial del documento: EMITIDO
        vale.setEstadoVale(0);
        vale.setEstado(true);
        vale.setEstadoComprobante(false);

        // Todavía no ha sido consumido ni facturado.
        vale.setCodigoFactura(null);
        vale.setFechaConsumo(null);
        vale.setCantidadConsumida(null);
        vale.setPrecioReal(null);
        vale.setImporte(null);

        // 12. Guardar en PostgreSQL
        LogisVales guardado =
                valesRepository.saveAndFlush(vale);

        // 13. Responder al cliente
        return new RegistroValeResponse(
                "Vale registrado correctamente",
                guardado.getCodigoVale(),
                guardado.getEstadoVale(),
                guardado.getFechaEmision(),
                guardado.getCantidadEmitida(),
                guardado.getPrecio()
        );
    }

    /**
     * Genera AAAAMMCCCC.
     * El correlativo avanza durante todo el año
     * y vuelve a comenzar en enero.
     */
    private String generarCodigoVale(YearMonth periodo) {

        int anio = periodo.getYear();

        // Bloqueo transaccional exclusivo por año.
        // Debe ejecutarse dentro de @Transactional.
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

        // Busca el mayor correlativo del año,
        // incluso si pertenece a otro mes.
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
