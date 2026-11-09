
package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.dto.GastoConsultaResponse;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.util.List;

@Repository
public class ValesConsultaRepository {

    private final JdbcTemplate jdbcTemplate;

    public ValesConsultaRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * 1. Consultar los gastos totales de un periodo.
     *
     * Solo considera:
     * - Vales activos.
     * - Estado 3 (USADO).
     * - Cantidad consumida e importe registrados.
     */
    public GastoConsultaResponse consultarGastosAnuales(
            Integer anio,
            Timestamp inicio,
            Timestamp fin) {

        String sql = """
                SELECT
                    COUNT(*) AS cantidad_vales,
                    COALESCE(
                        SUM(cantidad_consumida), 0
                    ) AS galones_consumidos,
                    COALESCE(
                        SUM(importe), 0
                    ) AS importe_total
                FROM logis_vales
                WHERE fecha_consumo >= ?
                  AND fecha_consumo < ?
                  AND estado_vale = 3
                  AND estado IS TRUE
                  AND cantidad_consumida IS NOT NULL
                  AND importe IS NOT NULL
                """;

        return jdbcTemplate.queryForObject(
                sql,
                (rs, rowNum) -> new GastoConsultaResponse(
                        anio,
                        null,
                        null,
                        rs.getLong("cantidad_vales"),
                        dosDecimales(
                                rs.getBigDecimal(
                                        "galones_consumidos"
                                )
                        ),
                        dosDecimales(
                                rs.getBigDecimal(
                                        "importe_total"
                                )
                        )
                ),
                inicio,
                fin
        );
    }

    /**
     * 2. Consultar gastos agrupados por mes.
     *
     * Devuelve los meses que tienen consumos.
     */
    public List<GastoConsultaResponse> consultarGastosMensuales(
            Integer anio,
            Timestamp inicio,
            Timestamp fin) {

        String sql = """
                SELECT
                    EXTRACT(
                        MONTH FROM fecha_consumo
                    )::INTEGER AS mes,

                    COUNT(*) AS cantidad_vales,

                    COALESCE(
                        SUM(cantidad_consumida), 0
                    ) AS galones_consumidos,

                    COALESCE(
                        SUM(importe), 0
                    ) AS importe_total

                FROM logis_vales

                WHERE fecha_consumo >= ?
                  AND fecha_consumo < ?
                  AND estado_vale = 3
                  AND estado IS TRUE
                  AND cantidad_consumida IS NOT NULL
                  AND importe IS NOT NULL

                GROUP BY
                    EXTRACT(MONTH FROM fecha_consumo)

                ORDER BY mes
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new GastoConsultaResponse(
                        anio,
                        rs.getInt("mes"),
                        null,
                        rs.getLong("cantidad_vales"),
                        dosDecimales(
                                rs.getBigDecimal(
                                        "galones_consumidos"
                                )
                        ),
                        dosDecimales(
                                rs.getBigDecimal(
                                        "importe_total"
                                )
                        )
                ),
                inicio,
                fin
        );
    }

    /**
     * 3. Consultar gastos agrupados por suministro.
     *
     * Los límites de fecha pueden corresponder
     * a un año completo o a un mes específico.
     */
    public List<GastoConsultaResponse> consultarGastosPorSuministro(
            Integer anio,
            Integer mes,
            Timestamp inicio,
            Timestamp fin) {

        String sql = """
                SELECT
                    id_suministro,

                    COUNT(*) AS cantidad_vales,

                    COALESCE(
                        SUM(cantidad_consumida), 0
                    ) AS galones_consumidos,

                    COALESCE(
                        SUM(importe), 0
                    ) AS importe_total

                FROM logis_vales

                WHERE fecha_consumo >= ?
                  AND fecha_consumo < ?
                  AND estado_vale = 3
                  AND estado IS TRUE
                  AND cantidad_consumida IS NOT NULL
                  AND importe IS NOT NULL

                GROUP BY id_suministro

                ORDER BY
                    importe_total DESC,
                    id_suministro
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new GastoConsultaResponse(
                        anio,
                        mes,
                        rs.getString("id_suministro"),
                        rs.getLong("cantidad_vales"),
                        dosDecimales(
                                rs.getBigDecimal(
                                        "galones_consumidos"
                                )
                        ),
                        dosDecimales(
                                rs.getBigDecimal(
                                        "importe_total"
                                )
                        )
                ),
                inicio,
                fin
        );
    }

    /**
     * Formatea los resultados con dos decimales.
     */
    private BigDecimal dosDecimales(BigDecimal valor) {

        if (valor == null) {
            return BigDecimal.ZERO.setScale(2);
        }

        return valor.setScale(
                2,
                RoundingMode.HALF_UP
        );
    }
}
