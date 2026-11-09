
package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.GastoConsultaResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.repository.ValesConsultaRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ValesConsultaService {

    private final ValesConsultaRepository consultaRepository;

    public ValesConsultaService(
            ValesConsultaRepository consultaRepository) {

        this.consultaRepository = consultaRepository;
    }

    /**
     * Servicio 7.1 - Consultar gastos anuales.
     */
    public GastoConsultaResponse consultarGastosAnuales(
            Integer anio) {

        validarAnio(anio);

        Timestamp inicio = inicioAnio(anio);
        Timestamp fin = finAnio(anio);

        return consultaRepository.consultarGastosAnuales(
                anio,
                inicio,
                fin
        );
    }

    /**
     * Servicio 7.2 - Consultar gastos mensuales.
     */
    public List<GastoConsultaResponse> consultarGastosMensuales(
            Integer anio) {

        validarAnio(anio);

        Timestamp inicio = inicioAnio(anio);
        Timestamp fin = finAnio(anio);

        return consultaRepository.consultarGastosMensuales(
                anio,
                inicio,
                fin
        );
    }

    /**
     * Servicio 7.3 - Consultar gastos por suministro.
     *
     * El año es obligatorio.
     * El mes es opcional.
     */
    public List<GastoConsultaResponse> consultarGastosPorSuministro(
            Integer anio,
            Integer mes) {

        validarAnio(anio);

        Timestamp inicio;
        Timestamp fin;

        if (mes == null) {

            // Consultar el año completo.
            inicio = inicioAnio(anio);
            fin = finAnio(anio);

        } else {

            // Consultar únicamente el mes solicitado.
            validarMes(mes);

            LocalDate fechaInicio = LocalDate.of(
                    anio,
                    mes,
                    1
            );

            inicio = Timestamp.valueOf(
                    fechaInicio.atStartOfDay()
            );

            fin = Timestamp.valueOf(
                    fechaInicio.plusMonths(1).atStartOfDay()
            );
        }

        return consultaRepository.consultarGastosPorSuministro(
                anio,
                mes,
                inicio,
                fin
        );
    }

    /**
     * Verifica el rango del año.
     */
    private void validarAnio(Integer anio) {

        if (anio == null || anio < 2000 || anio > 2100) {

            throw new BusinessRuleException(
                    "El año debe estar entre 2000 y 2100."
            );
        }
    }

    /**
     * Verifica el rango del mes.
     */
    private void validarMes(Integer mes) {

        if (mes == null || mes < 1 || mes > 12) {

            throw new BusinessRuleException(
                    "El mes debe estar entre 1 y 12."
            );
        }
    }

    /**
     * Primer instante del año.
     */
    private Timestamp inicioAnio(Integer anio) {

        return Timestamp.valueOf(
                LocalDate.of(
                        anio, 1, 1
                ).atStartOfDay()
        );
    }

    /**
     * Primer instante del año siguiente.
     *
     * El límite superior es exclusivo.
     */
    private Timestamp finAnio(Integer anio) {

        return Timestamp.valueOf(
                LocalDate.of(
                        anio + 1, 1, 1
                ).atStartOfDay()
        );
    }
}
