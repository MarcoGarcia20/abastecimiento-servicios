
package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.dto.CatalogoResponse;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class CatalogosRepository {

    private final JdbcTemplate jdbcTemplate;

    public CatalogosRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Convierte filas SQL al DTO estándar.
     */
    private final RowMapper<CatalogoResponse> catalogoMapper =
            (rs, rowNum) -> new CatalogoResponse(
                    rs.getString("codigo"),
                    rs.getString("nombre")
            );

    /**
     * 1. Consultar zonales.
     */
    public List<CatalogoResponse> listarZonales() {

        String sql = """
                SELECT
                    TRIM(id_zona) AS codigo,
                    TRIM(nom_zona) AS nombre
                FROM zonal
                ORDER BY nom_zona
                """;

        return jdbcTemplate.query(
                sql,
                catalogoMapper
        );
    }

    /**
     * 2. Consultar localidades de una zonal.
     */
    public List<CatalogoResponse> listarLocalidades(
            String codigoZonal) {

        String sql = """
                SELECT
                    TRIM(id_localidad) AS codigo,
                    TRIM(nom_localidad) AS nombre
                FROM localidad
                WHERE TRIM(id_zona) = ?
                ORDER BY nom_localidad
                """;

        return jdbcTemplate.query(
                sql,
                catalogoMapper,
                codigoZonal
        );
    }

    /**
     * 3. Consultar proveedores.
     */
    public List<CatalogoResponse> listarProveedores() {

        String sql = """
                SELECT
                    TRIM(cod_proveedor) AS codigo,
                    TRIM(razon_social) AS nombre
                FROM proveedor
                ORDER BY razon_social
                """;

        return jdbcTemplate.query(
                sql,
                catalogoMapper
        );
    }

    /**
     * 4. Consultar contratos de un proveedor.
     */
    public List<CatalogoResponse> listarContratos(
            String codigoProveedor) {

        String sql = """
                SELECT
                    TRIM(cod_contrato) AS codigo,
                    TRIM(cod_contrato) AS nombre
                FROM logis_contrato_vale
                WHERE TRIM(ruc) = ?
                ORDER BY cod_contrato
                """;

        return jdbcTemplate.query(
                sql,
                catalogoMapper,
                codigoProveedor
        );
    }

    /**
     * 5. Consultar trabajadores con sus nombres.
     */
    public List<CatalogoResponse> listarTrabajadores() {

        String sql = """
                SELECT
                    TRIM(t.dni) AS codigo,
                    TRIM(
                        CONCAT_WS(
                            ' ',
                            NULLIF(TRIM(p.nombre), ''),
                            NULLIF(TRIM(p.ap_paterno), ''),
                            NULLIF(TRIM(p.ap_materno), '')
                        )
                    ) AS nombre
                FROM trabajador t
                INNER JOIN persona p
                    ON p.codigo_persona = t.codigo_persona
                ORDER BY
                    p.ap_paterno,
                    p.ap_materno,
                    p.nombre
                """;

        return jdbcTemplate.query(
                sql,
                catalogoMapper
        );
    }

    /**
     * 6. Consultar centros de costo.
     */
    public List<CatalogoResponse> listarCentrosCosto() {

        String sql = """
                SELECT
                    TRIM(cod_centro_costo) AS codigo,
                    TRIM(descripcion) AS nombre
                FROM centro_costo
                ORDER BY cod_centro_costo
                """;

        return jdbcTemplate.query(
                sql,
                catalogoMapper
        );
    }

    /**
     * 7. Consultar unidades móviles.
     */
    public List<CatalogoResponse> listarUnidadesMoviles() {

        String sql = """
                SELECT
                    codigo::TEXT AS codigo,
                    CONCAT_WS(
                        ' - ',
                        NULLIF(TRIM(placa), ''),
                        NULLIF(TRIM(tipo_vehiculo), ''),
                        NULLIF(TRIM(descripcion), '')
                    ) AS nombre
                FROM logis_unidad_maquinaria
                ORDER BY placa, codigo
                """;

        return jdbcTemplate.query(
                sql,
                catalogoMapper
        );
    }
}
