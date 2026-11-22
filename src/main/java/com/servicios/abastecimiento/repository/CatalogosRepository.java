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
        return jdbcTemplate.query(sql, catalogoMapper);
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
        return jdbcTemplate.query(sql, catalogoMapper, codigoZonal);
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
        return jdbcTemplate.query(sql, catalogoMapper);
    }

    /**
     * 4. Consultar contratos activos de un proveedor.
     */
    public List<CatalogoResponse> listarContratos(
            String codigoProveedor) {
        String sql = """
                SELECT
                    TRIM(cod_contrato) AS codigo,
                    TRIM(cod_contrato) AS nombre
                FROM logis_contrato_vale
                WHERE TRIM(ruc) = ?
                  AND estado IS TRUE
                ORDER BY cod_contrato
                """;
        return jdbcTemplate.query(sql, catalogoMapper, codigoProveedor);
    }

    /**
     * 5. Consultar trabajadores con sus nombres y cargo (opcionalmente filtrado por cargo).
     */
    public List<CatalogoResponse> listarTrabajadores(String cargo) {
        if (cargo != null && !cargo.isBlank()) {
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
                        ) AS nombre,
                        TRIM(t.cod_cargo) AS cargo
                    FROM trabajador t
                    INNER JOIN persona p
                        ON p.codigo_persona = t.codigo_persona
                    WHERE t.cod_estado IS TRUE
                      AND UPPER(TRIM(t.cod_cargo)) = UPPER(TRIM(?))
                    ORDER BY
                        p.ap_paterno,
                        p.ap_materno,
                        p.nombre
                    """;
            return jdbcTemplate.query(
                    sql,
                    (rs, rowNum) -> new CatalogoResponse(
                            rs.getString("codigo"),
                            rs.getString("nombre"),
                            rs.getString("cargo"),
                            null
                    ),
                    cargo
            );
        }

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
                    ) AS nombre,
                    TRIM(t.cod_cargo) AS cargo
                FROM trabajador t
                INNER JOIN persona p
                    ON p.codigo_persona = t.codigo_persona
                WHERE t.cod_estado IS TRUE
                ORDER BY
                    p.ap_paterno,
                    p.ap_materno,
                    p.nombre
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new CatalogoResponse(
                        rs.getString("codigo"),
                        rs.getString("nombre"),
                        rs.getString("cargo"),
                        null
                )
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
        return jdbcTemplate.query(sql, catalogoMapper);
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
        return jdbcTemplate.query(sql, catalogoMapper);
    }

    /**
     * 8. Consultar suministros con su precio (del contrato si se indica contrato, o de la lista de precios si es S/C).
     */
    public List<CatalogoResponse> listarSuministros(String codContrato) {
        if (codContrato != null
                && !codContrato.isBlank()
                && !codContrato.trim().equalsIgnoreCase("S/C")) {

            String sql = """
                    SELECT
                        TRIM(s.id_suministro) AS codigo,
                        TRIM(s.descripcion) AS nombre,
                        'PRECIO_CONTRATO' AS origen,
                        d.precio_contrato AS precio
                    FROM logis_contrato_detalle d
                    INNER JOIN suministro s
                        ON TRIM(s.id_suministro) = TRIM(d.id_suministro)
                    WHERE TRIM(d.cod_contrato) = TRIM(?)
                      AND d.estado IS TRUE
                      AND s.estado IS TRUE
                    ORDER BY s.id_suministro
                    """;

            return jdbcTemplate.query(
                    sql,
                    (rs, rowNum) -> new CatalogoResponse(
                            rs.getString("codigo"),
                            rs.getString("nombre"),
                            rs.getString("origen"),
                            rs.getBigDecimal("precio")
                    ),
                    codContrato.trim()
            );
        }

        String sql = """
                SELECT
                    TRIM(id_suministro) AS codigo,
                    TRIM(descripcion) AS nombre,
                    'LISTA_PRECIOS' AS origen,
                    precio_referencial AS precio
                FROM suministro
                WHERE estado IS TRUE
                ORDER BY id_suministro
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new CatalogoResponse(
                        rs.getString("codigo"),
                        rs.getString("nombre"),
                        rs.getString("origen"),
                        rs.getBigDecimal("precio")
                )
        );
    }
}
