package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.CatalogoResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.repository.CatalogosRepository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class CatalogosService {

    private final CatalogosRepository catalogosRepository;
    private final JdbcTemplate jdbcTemplate;

    public CatalogosService(
            CatalogosRepository catalogosRepository,
            JdbcTemplate jdbcTemplate) {

        this.catalogosRepository = catalogosRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<CatalogoResponse> listarZonales() {
        return catalogosRepository.listarZonales();
    }

    public List<CatalogoResponse> listarLocalidades(
            String codigoZonal) {

        String codigo = limpiar(codigoZonal);

        if (codigo.isEmpty()) {
            throw new BusinessRuleException(
                    "Debe seleccionar una zonal."
            );
        }

        if (codigo.length() > 2) {
            throw new BusinessRuleException(
                    "El código de zonal no puede "
                    + "superar 2 caracteres."
            );
        }

        return catalogosRepository.listarLocalidades(codigo);
    }

    public List<CatalogoResponse> listarProveedores() {
        return catalogosRepository.listarProveedores();
    }

    public List<CatalogoResponse> listarContratos(
            String codigoProveedor) {

        String codigo = limpiar(codigoProveedor);

        if (!codigo.matches("\\d{11}")) {
            throw new BusinessRuleException(
                    "El RUC del proveedor debe "
                    + "contener exactamente 11 dígitos."
            );
        }

        return catalogosRepository.listarContratos(codigo);
    }

    public List<CatalogoResponse> listarTrabajadores(String cargo) {
        return catalogosRepository.listarTrabajadores(limpiar(cargo));
    }

    public List<CatalogoResponse> listarCentrosCosto() {
        return catalogosRepository.listarCentrosCosto();
    }

    public List<CatalogoResponse> listarUnidadesMoviles() {
        return catalogosRepository.listarUnidadesMoviles();
    }

    public List<CatalogoResponse> listarSuministros(String contrato) {
        return catalogosRepository.listarSuministros(limpiar(contrato));
    }

    /**
     * Devuelve los grifos geolocalizados con su contrato vigente, tarifas por combustible y gasto acumulado.
     */
    public List<Map<String, Object>> listarGrifosMapa() {
        List<Map<String, Object>> proveedores = jdbcTemplate.queryForList("""
                SELECT TRIM(p.cod_proveedor) AS cod_proveedor,
                       p.razon_social,
                       p.direccion,
                       p.latitud,
                       p.longitud,
                       TRIM(COALESCE(p.cod_zonal, '01')) AS cod_zonal,
                       TRIM(COALESCE(p.cod_localidad, '02')) AS cod_localidad,
                       (SELECT TRIM(c.cod_contrato)
                        FROM logis_contrato_vale c
                        WHERE TRIM(c.ruc) = TRIM(p.cod_proveedor) AND c.estado IS TRUE
                        ORDER BY c.fecha_fin DESC NULLS LAST
                        LIMIT 1) AS cod_contrato,
                       COALESCE((SELECT COUNT(*) FROM logis_vales v
                                 WHERE TRIM(v.cod_proveedor) = TRIM(p.cod_proveedor)
                                   AND v.estado IS TRUE AND v.estado_vale = 3), 0) AS total_vales,
                       COALESCE((SELECT SUM(v.importe) FROM logis_vales v
                                 WHERE TRIM(v.cod_proveedor) = TRIM(p.cod_proveedor)
                                   AND v.estado IS TRUE AND v.estado_vale = 3), 0) AS total_gasto
                FROM proveedor p
                ORDER BY p.razon_social
                """);

        List<Map<String, Object>> detallesContrato = jdbcTemplate.queryForList("""
                SELECT TRIM(d.cod_contrato) AS cod_contrato,
                       TRIM(d.id_suministro) AS id_suministro,
                       s.descripcion,
                       d.precio_contrato
                FROM logis_contrato_detalle d
                JOIN suministro s ON TRIM(s.id_suministro) = TRIM(d.id_suministro)
                WHERE d.estado IS TRUE
                ORDER BY d.id_suministro
                """);

        List<Map<String, Object>> preciosLista = jdbcTemplate.queryForList("""
                SELECT TRIM(id_suministro) AS id_suministro, descripcion, precio_referencial
                FROM suministro
                WHERE estado IS TRUE
                ORDER BY id_suministro
                """);

        List<Map<String, Object>> resultado = new ArrayList<>();
        for (Map<String, Object> p : proveedores) {
            Map<String, Object> item = new LinkedHashMap<>();
            String codContrato = p.get("cod_contrato") != null ? p.get("cod_contrato").toString().trim() : null;
            item.put("codProveedor", p.get("cod_proveedor"));
            item.put("razonSocial", p.get("razon_social"));
            item.put("direccion", p.get("direccion"));
            item.put("latitud", p.get("latitud"));
            item.put("longitud", p.get("longitud"));
            item.put("codZonal", p.get("cod_zonal"));
            item.put("codLocalidad", p.get("cod_localidad"));
            item.put("codContrato", codContrato != null ? codContrato : "S/C");
            item.put("totalVales", ((Number) p.get("total_vales")).longValue());
            item.put("totalGasto", p.get("total_gasto"));

            List<Map<String, Object>> tarifas = new ArrayList<>();
            if (codContrato != null) {
                for (Map<String, Object> d : detallesContrato) {
                    if (codContrato.equals(d.get("cod_contrato"))) {
                        tarifas.add(Map.of(
                                "idSuministro", d.get("id_suministro"),
                                "descripcion", d.get("descripcion"),
                                "precio", d.get("precio_contrato"),
                                "esContrato", true
                        ));
                    }
                }
            } else {
                for (Map<String, Object> s : preciosLista) {
                    tarifas.add(Map.of(
                            "idSuministro", s.get("id_suministro"),
                            "descripcion", s.get("descripcion"),
                            "precio", s.get("precio_referencial"),
                            "esContrato", false
                    ));
                }
            }
            item.put("tarifas", tarifas);
            resultado.add(item);
        }
        return resultado;
    }

    private String limpiar(String valor) {
        return valor == null ? "" : valor.trim();
    }
}
