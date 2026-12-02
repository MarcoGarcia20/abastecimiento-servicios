package com.servicios.abastecimiento.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class InteligenciaService {

    private final JdbcTemplate jdbcTemplate;

    public InteligenciaService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Motor Antifraude: analiza patrones de riesgo en tiempo real.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> analizarAlertasAntifraude() {
        List<Map<String, Object>> vales = jdbcTemplate.queryForList("""
                SELECT v.codigo_vale, v.cod_trabajador, v.codigo_unidad, v.cod_proveedor,
                       v.nrocontrato, v.id_suministro, v.cantidad_emitida, v.cantidad_consumida,
                       v.precio, v.precio_real, v.importe, v.estado_vale, v.fecha_emision,
                       v.fecha_autorizacion, v.fecha_consumo, v.cod_centrocosto,
                       u.placa, u.descripcion AS unidad_desc, p.razon_social AS proveedor_nombre
                FROM logis_vales v
                LEFT JOIN logis_unidad_maquinaria u ON u.codigo = v.codigo_unidad
                LEFT JOIN proveedor p ON p.cod_proveedor = v.cod_proveedor
                WHERE v.estado IS TRUE AND v.estado_vale <> 4
                ORDER BY v.fecha_emision DESC
                """);

        // Precio mínimo contratado vigente por suministro
        Map<String, BigDecimal> minPrecioContrato = new HashMap<>();
        jdbcTemplate.queryForList("""
                SELECT TRIM(d.id_suministro) AS id_sum, MIN(d.precio_contrato) AS min_precio
                FROM logis_contrato_detalle d
                JOIN logis_contrato_vale c ON c.cod_contrato = d.cod_contrato
                WHERE d.estado IS TRUE AND c.estado IS TRUE
                GROUP BY TRIM(d.id_suministro)
                """).forEach(row -> {
            String key = String.valueOf(row.get("id_sum"));
            BigDecimal min = toBd(row.get("min_precio"));
            if (min.compareTo(BigDecimal.ZERO) > 0) {
                minPrecioContrato.put(key, min);
            }
        });

        // Promedio histórico de galones por unidad móvil
        Map<Integer, List<BigDecimal>> galonesPorUnidad = new HashMap<>();
        for (Map<String, Object> v : vales) {
            Integer unidad = toInt(v.get("codigo_unidad"));
            BigDecimal gal = v.get("cantidad_consumida") != null ? toBd(v.get("cantidad_consumida")) : toBd(v.get("cantidad_emitida"));
            if (unidad != null && gal.compareTo(BigDecimal.ZERO) > 0) {
                galonesPorUnidad.computeIfAbsent(unidad, k -> new ArrayList<>()).add(gal);
            }
        }

        Map<Integer, BigDecimal> promedioUnidad = new HashMap<>();
        galonesPorUnidad.forEach((u, lista) -> {
            BigDecimal sum = lista.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
            promedioUnidad.put(u, sum.divide(BigDecimal.valueOf(lista.size()), 2, RoundingMode.HALF_UP));
        });

        List<Map<String, Object>> alertas = new ArrayList<>();
        BigDecimal ahorroPerdidoTotal = BigDecimal.ZERO;
        LocalDateTime ahora = LocalDateTime.now();

        // Regla 1: Doble abastecimiento (< 24h en misma unidad o mismo chofer)
        for (int i = 0; i < vales.size(); i++) {
            Map<String, Object> a = vales.get(i);
            LocalDateTime fa = toLdt(a.get("fecha_emision"));
            if (fa == null) continue;
            for (int j = i + 1; j < vales.size(); j++) {
                Map<String, Object> b = vales.get(j);
                LocalDateTime fb = toLdt(b.get("fecha_emision"));
                if (fb == null) continue;
                long horas = Math.abs(Duration.between(fa, fb).toHours());
                if (horas <= 24) {
                    boolean mismaUnidad = String.valueOf(a.get("codigo_unidad")).equals(String.valueOf(b.get("codigo_unidad")));
                    boolean mismoChofer = String.valueOf(a.get("cod_trabajador")).trim().equals(String.valueOf(b.get("cod_trabajador")).trim());
                    if (mismaUnidad || mismoChofer) {
                        Map<String, Object> al = new LinkedHashMap<>();
                        al.put("id", "DOB-" + a.get("codigo_vale") + "-" + b.get("codigo_vale"));
                        al.put("tipo", "DOBLE_ABASTECIMIENTO");
                        al.put("severidad", "ALTA");
                        al.put("codigoVale", trimStr(a.get("codigo_vale")));
                        al.put("titulo", "Doble abastecimiento en menos de 24h");
                        al.put("detalle", String.format(
                                "Los vales %s y %s comparten %s con solo %d hora(s) de diferencia.",
                                trimStr(a.get("codigo_vale")),
                                trimStr(b.get("codigo_vale")),
                                mismaUnidad ? "la unidad " + trimStr(a.get("placa")) : "el chofer DNI " + trimStr(a.get("cod_trabajador")),
                                horas
                        ));
                        al.put("montoImpacto", toBd(a.get("importe")).compareTo(BigDecimal.ZERO) > 0
                                ? toBd(a.get("importe"))
                                : toBd(a.get("cantidad_emitida")).multiply(toBd(a.get("precio"))).setScale(2, RoundingMode.HALF_UP));
                        al.put("fecha", fa);
                        alertas.add(al);
                        break;
                    }
                }
            }
        }

        // Regla 2, 3 y 4 por vale
        for (Map<String, Object> v : vales) {
            String codigo = trimStr(v.get("codigo_vale"));
            Integer estado = toInt(v.get("estado_vale"));
            Integer unidad = toInt(v.get("codigo_unidad"));
            BigDecimal gal = v.get("cantidad_consumida") != null ? toBd(v.get("cantidad_consumida")) : toBd(v.get("cantidad_emitida"));
            BigDecimal precio = v.get("precio_real") != null ? toBd(v.get("precio_real")) : toBd(v.get("precio"));

            // Regla 2: Sobregasto atípico (> +30% sobre promedio de la unidad)
            BigDecimal prom = unidad != null ? promedioUnidad.get(unidad) : null;
            if (prom != null && prom.compareTo(BigDecimal.ZERO) > 0
                    && galonesPorUnidad.getOrDefault(unidad, List.of()).size() >= 3) {
                BigDecimal umbral = prom.multiply(new BigDecimal("1.30"));
                if (gal.compareTo(umbral) > 0) {
                    BigDecimal pct = gal.subtract(prom)
                            .multiply(BigDecimal.valueOf(100))
                            .divide(prom, 1, RoundingMode.HALF_UP);
                    Map<String, Object> al = new LinkedHashMap<>();
                    al.put("id", "SOB-" + codigo);
                    al.put("tipo", "SOBREGASTO_ATIPICO");
                    al.put("severidad", "ALTA");
                    al.put("codigoVale", codigo);
                    al.put("titulo", "Consumo +" + pct + "% sobre promedio de unidad " + trimStr(v.get("placa")));
                    al.put("detalle", String.format(
                            "Se registraron %.2f gal frente al promedio histórico de %.2f gal para %s.",
                            gal, prom, trimStr(v.get("unidad_desc"))
                    ));
                    al.put("montoImpacto", gal.subtract(prom).multiply(precio).setScale(2, RoundingMode.HALF_UP));
                    al.put("fecha", toLdt(v.get("fecha_emision")));
                    alertas.add(al);
                }
            }

            // Regla 3: Fuga por compra sin contrato (S/C) más cara que tarifa pactada
            String contrato = trimStr(v.get("nrocontrato"));
            String idSum = trimStr(v.get("id_suministro"));
            if (contrato.isEmpty() || "S/C".equalsIgnoreCase(contrato)) {
                BigDecimal minPrecio = minPrecioContrato.get(idSum);
                if (minPrecio != null && precio.compareTo(minPrecio) > 0) {
                    BigDecimal perdido = precio.subtract(minPrecio).multiply(gal).setScale(2, RoundingMode.HALF_UP);
                    ahorroPerdidoTotal = ahorroPerdidoTotal.add(perdido);
                    Map<String, Object> al = new LinkedHashMap<>();
                    al.put("id", "FUG-" + codigo);
                    al.put("tipo", "FUGA_SIN_CONTRATO");
                    al.put("severidad", "MEDIA");
                    al.put("codigoVale", codigo);
                    al.put("titulo", "Compra sin contrato sobre tarifa pactada");
                    al.put("detalle", String.format(
                            "Vale %s comprado a S/ %.2f/gal sin contrato (tarifa vigente: S/ %.2f/gal). Sobrecosto: S/ %.2f.",
                            codigo, precio, minPrecio, perdido
                    ));
                    al.put("montoImpacto", perdido);
                    al.put("fecha", toLdt(v.get("fecha_emision")));
                    alertas.add(al);
                }
            }

            // Regla 4: Vale autorizado > 48h sin despachar
            if (Integer.valueOf(1).equals(estado)) {
                LocalDateTime fAut = toLdt(v.get("fecha_autorizacion"));
                if (fAut != null) {
                    long horas = Duration.between(fAut, ahora).toHours();
                    if (horas >= 48) {
                        Map<String, Object> al = new LinkedHashMap<>();
                        al.put("id", "EST-" + codigo);
                        al.put("tipo", "VALE_ESTANCADO");
                        al.put("severidad", "MEDIA");
                        al.put("codigoVale", codigo);
                        al.put("titulo", "Vale autorizado sin despachar (" + (horas / 24) + " días)");
                        al.put("detalle", String.format(
                                "El vale %s fue autorizado hace %d horas para %s y sigue abierto en grifo.",
                                codigo, horas, trimStr(v.get("proveedor_nombre"))
                        ));
                        al.put("montoImpacto", gal.multiply(precio).setScale(2, RoundingMode.HALF_UP));
                        al.put("fecha", fAut);
                        alertas.add(al);
                    }
                }
            }
        }

        alertas.sort(Comparator.comparing(a -> "ALTA".equals(a.get("severidad")) ? 0 : 1));
        long altas = alertas.stream().filter(a -> "ALTA".equals(a.get("severidad"))).count();
        long medias = alertas.stream().filter(a -> "MEDIA".equals(a.get("severidad"))).count();

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("totalAlertas", alertas.size());
        resp.put("severidadAlta", altas);
        resp.put("severidadMedia", medias);
        resp.put("ahorroPerdidoEstimado", ahorroPerdidoTotal.setScale(2, RoundingMode.HALF_UP));
        resp.put("alertas", alertas);
        return resp;
    }

    /**
     * Rendimiento real de flota (km/gal) usando las lecturas del odómetro.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> consultarRendimientoFlota() {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList("""
                SELECT u.codigo AS codigo_unidad,
                       u.placa,
                       u.descripcion,
                       u.tipo_vehiculo,
                       COUNT(v.codigo_vale) AS cantidad_vales,
                       COALESCE(SUM(v.cantidad_consumida), 0) AS total_galones,
                       COALESCE(SUM(v.importe), 0) AS total_gasto,
                       MIN(v.kilometraje) AS km_inicial,
                       MAX(v.kilometraje) AS km_actual
                FROM logis_unidad_maquinaria u
                LEFT JOIN logis_vales v
                  ON v.codigo_unidad = u.codigo
                 AND v.estado IS TRUE
                 AND v.estado_vale = 3
                GROUP BY u.codigo, u.placa, u.descripcion, u.tipo_vehiculo
                ORDER BY u.codigo
                """);

        List<Map<String, Object>> result = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            BigDecimal kmMin = r.get("km_inicial") != null ? toBd(r.get("km_inicial")) : null;
            BigDecimal kmMax = r.get("km_actual") != null ? toBd(r.get("km_actual")) : null;
            BigDecimal galones = toBd(r.get("total_galones"));
            BigDecimal kmRecorridos = (kmMin != null && kmMax != null && kmMax.compareTo(kmMin) > 0)
                    ? kmMax.subtract(kmMin).setScale(1, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            BigDecimal kmPorGalon = (kmRecorridos.compareTo(BigDecimal.ZERO) > 0 && galones.compareTo(BigDecimal.ZERO) > 0)
                    ? kmRecorridos.divide(galones, 2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            String estadoEficiencia = kmPorGalon.compareTo(new BigDecimal("12")) >= 0
                    ? "OPTIMO"
                    : kmPorGalon.compareTo(new BigDecimal("7")) >= 0
                        ? "MODERADO"
                        : kmRecorridos.compareTo(BigDecimal.ZERO) == 0 ? "SIN_DATOS" : "REVISAR";

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("codigoUnidad", toInt(r.get("codigo_unidad")));
            item.put("placa", trimStr(r.get("placa")));
            item.put("descripcion", trimStr(r.get("descripcion")));
            item.put("tipoVehiculo", trimStr(r.get("tipo_vehiculo")));
            item.put("cantidadVales", ((Number) r.get("cantidad_vales")).longValue());
            item.put("totalGalones", galones.setScale(2, RoundingMode.HALF_UP));
            item.put("totalGasto", toBd(r.get("total_gasto")).setScale(2, RoundingMode.HALF_UP));
            item.put("kmInicial", kmMin);
            item.put("kmActual", kmMax);
            item.put("kmRecorridos", kmRecorridos);
            item.put("kmPorGalon", kmPorGalon);
            item.put("estadoEficiencia", estadoEficiencia);
            result.add(item);
        }

        result.sort((a, b) -> toBd(b.get("kmPorGalon")).compareTo(toBd(a.get("kmPorGalon"))));
        return result;
    }

    /**
     * Semáforo presupuestal por Centro de Costo.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> consultarPresupuestos(Integer anioParam, Integer mesParam) {
        int anio = anioParam != null ? anioParam : Year.now().getValue();
        List<Map<String, Object>> rows;
        if (mesParam != null && mesParam >= 1 && mesParam <= 12) {
            rows = jdbcTemplate.queryForList("""
                    SELECT c.cod_centro_costo,
                           c.descripcion,
                           COALESCE(c.presupuesto_mensual, 3000.00) AS presupuesto,
                           COALESCE(SUM(CASE
                               WHEN v.estado_vale = 3 THEN COALESCE(v.importe, 0)
                               WHEN v.estado_vale IN (0, 1) THEN COALESCE(v.cantidad_emitida * v.precio, 0)
                               ELSE 0
                           END), 0) AS gasto_actual,
                           COUNT(v.codigo_vale) AS cantidad_vales
                    FROM centro_costo c
                    LEFT JOIN logis_vales v
                      ON TRIM(v.cod_centrocosto) = TRIM(c.cod_centro_costo)
                     AND v.estado IS TRUE
                     AND v.estado_vale <> 4
                     AND EXTRACT(YEAR FROM COALESCE(v.fecha_consumo, v.fecha_emision)) = ?
                     AND EXTRACT(MONTH FROM COALESCE(v.fecha_consumo, v.fecha_emision)) = ?
                    GROUP BY c.cod_centro_costo, c.descripcion, c.presupuesto_mensual
                    ORDER BY gasto_actual DESC, c.cod_centro_costo
                    """, anio, mesParam);
        } else {
            rows = jdbcTemplate.queryForList("""
                    SELECT c.cod_centro_costo,
                           c.descripcion,
                           COALESCE(c.presupuesto_mensual, 3000.00) AS presupuesto,
                           COALESCE(SUM(CASE
                               WHEN v.estado_vale = 3 THEN COALESCE(v.importe, 0)
                               WHEN v.estado_vale IN (0, 1) THEN COALESCE(v.cantidad_emitida * v.precio, 0)
                               ELSE 0
                           END), 0) AS gasto_actual,
                           COUNT(v.codigo_vale) AS cantidad_vales
                    FROM centro_costo c
                    LEFT JOIN logis_vales v
                      ON TRIM(v.cod_centrocosto) = TRIM(c.cod_centro_costo)
                     AND v.estado IS TRUE
                     AND v.estado_vale <> 4
                     AND EXTRACT(YEAR FROM COALESCE(v.fecha_consumo, v.fecha_emision)) = ?
                    GROUP BY c.cod_centro_costo, c.descripcion, c.presupuesto_mensual
                    ORDER BY gasto_actual DESC, c.cod_centro_costo
                    """, anio);
        }

        List<Map<String, Object>> list = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            BigDecimal presupuesto = toBd(r.get("presupuesto"));
            BigDecimal gasto = toBd(r.get("gasto_actual"));
            BigDecimal pct = presupuesto.compareTo(BigDecimal.ZERO) > 0
                    ? gasto.multiply(BigDecimal.valueOf(100)).divide(presupuesto, 1, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            String semaforo = pct.compareTo(new BigDecimal("90")) >= 0
                    ? "ROJO"
                    : pct.compareTo(new BigDecimal("75")) >= 0 ? "AMBAR" : "VERDE";

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("codCentroCosto", trimStr(r.get("cod_centro_costo")));
            item.put("descripcion", trimStr(r.get("descripcion")));
            item.put("presupuestoMensual", presupuesto.setScale(2, RoundingMode.HALF_UP));
            item.put("gastoActual", gasto.setScale(2, RoundingMode.HALF_UP));
            item.put("disponible", presupuesto.subtract(gasto).setScale(2, RoundingMode.HALF_UP));
            item.put("porcentajeUso", pct);
            item.put("semaforo", semaforo);
            item.put("cantidadVales", ((Number) r.get("cantidad_vales")).longValue());
            list.add(item);
        }
        return list;
    }

    /**
     * Notificaciones operativas en tiempo real filtradas según el rol del usuario conectado.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> obtenerNotificaciones(String rol) {
        String r = rol == null ? "ADMIN" : rol.trim().toUpperCase();
        List<Map<String, Object>> items = new ArrayList<>();

        if ("JEFE".equals(r) || "ADMIN".equals(r)) {
            List<Map<String, Object>> emitidos = jdbcTemplate.queryForList("""
                    SELECT codigo_vale, cod_trabajador, id_suministro, cantidad_emitida, fecha_emision
                    FROM logis_vales
                    WHERE estado IS TRUE AND estado_vale = 0
                    ORDER BY fecha_emision DESC LIMIT 6
                    """);
            for (Map<String, Object> v : emitidos) {
                Map<String, Object> n = new LinkedHashMap<>();
                n.put("id", "AUT-" + trimStr(v.get("codigo_vale")));
                n.put("tipo", "AUTORIZACION");
                n.put("prioridad", "ALTA");
                n.put("titulo", "Vale #" + trimStr(v.get("codigo_vale")) + " pendiente de autorización");
                n.put("detalle", String.format("Chofer %s solicitó %.2f gal (%s).",
                        trimStr(v.get("cod_trabajador")), toBd(v.get("cantidad_emitida")), trimStr(v.get("id_suministro"))));
                n.put("ruta", "/autorizar?codigo=" + trimStr(v.get("codigo_vale")));
                n.put("fecha", toLdt(v.get("fecha_emision")));
                items.add(n);
            }
        }

        if ("OPERADOR".equals(r) || "ADMIN".equals(r)) {
            List<Map<String, Object>> autorizados = jdbcTemplate.queryForList("""
                    SELECT codigo_vale, cod_proveedor, id_suministro, cantidad_emitida, fecha_autorizacion
                    FROM logis_vales
                    WHERE estado IS TRUE AND estado_vale = 1
                    ORDER BY fecha_autorizacion DESC LIMIT 6
                    """);
            for (Map<String, Object> v : autorizados) {
                Map<String, Object> n = new LinkedHashMap<>();
                n.put("id", "ATE-" + trimStr(v.get("codigo_vale")));
                n.put("tipo", "DESPACHO");
                n.put("prioridad", "MEDIA");
                n.put("titulo", "Vale #" + trimStr(v.get("codigo_vale")) + " listo para despacho en grifo");
                n.put("detalle", String.format("Autorizado por %.2f gal (%s). Listo para escanear QR.",
                        toBd(v.get("cantidad_emitida")), trimStr(v.get("id_suministro"))));
                n.put("ruta", "/atencion?codigo=" + trimStr(v.get("codigo_vale")));
                n.put("fecha", toLdt(v.get("fecha_autorizacion")));
                items.add(n);
            }
        }

        if ("CONTADOR".equals(r) || "ADMIN".equals(r)) {
            List<Map<String, Object>> pendientesFact = jdbcTemplate.queryForList("""
                    SELECT codigo_vale, ticket, importe, fecha_consumo
                    FROM logis_vales
                    WHERE estado IS TRUE AND estado_vale = 3 AND codigo_factura IS NULL
                    ORDER BY fecha_consumo DESC LIMIT 5
                    """);
            for (Map<String, Object> v : pendientesFact) {
                Map<String, Object> n = new LinkedHashMap<>();
                n.put("id", "FAC-" + trimStr(v.get("codigo_vale")));
                n.put("tipo", "FACTURA");
                n.put("prioridad", "MEDIA");
                n.put("titulo", "Vale #" + trimStr(v.get("codigo_vale")) + " listo para liquidar factura");
                n.put("detalle", String.format("Ticket %s · Importe S/ %.2f pendiente de factura comercial.",
                        trimStr(v.get("ticket")), toBd(v.get("importe"))));
                n.put("ruta", "/facturas");
                n.put("fecha", toLdt(v.get("fecha_consumo")));
                items.add(n);
            }
        }

        if ("CHOFER".equals(r)) {
            List<Map<String, Object>> recientes = jdbcTemplate.queryForList("""
                    SELECT codigo_vale, estado_vale, fecha_autorizacion, fecha_emision, ticket
                    FROM logis_vales
                    WHERE estado IS TRUE AND estado_vale IN (1, 3)
                    ORDER BY COALESCE(fecha_autorizacion, fecha_emision) DESC LIMIT 4
                    """);
            for (Map<String, Object> v : recientes) {
                Integer st = toInt(v.get("estado_vale"));
                Map<String, Object> n = new LinkedHashMap<>();
                n.put("id", "CHF-" + trimStr(v.get("codigo_vale")));
                n.put("tipo", "VALE");
                n.put("prioridad", "NORMAL");
                n.put("titulo", Integer.valueOf(1).equals(st)
                        ? "Vale #" + trimStr(v.get("codigo_vale")) + " fue autorizado"
                        : "Vale #" + trimStr(v.get("codigo_vale")) + " atendido (" + trimStr(v.get("ticket")) + ")");
                n.put("detalle", Integer.valueOf(1).equals(st)
                        ? "Ya puedes presentar su código QR en el grifo."
                        : "Comprobante PDF y QR disponibles para consulta.");
                n.put("ruta", "/pdf");
                n.put("fecha", toLdt(v.get("fecha_autorizacion") != null ? v.get("fecha_autorizacion") : v.get("fecha_emision")));
                items.add(n);
            }
        }

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("total", items.size());
        resp.put("actualizadoEn", LocalDateTime.now());
        resp.put("notificaciones", items);
        return resp;
    }

    /**
     * Analítica avanzada para Consultar Gastos: ahorro por contratos, desglose por proveedor y top unidades.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> consultarAnaliticaAvanzada(int anio, Integer mes) {
        String filtroMes = (mes != null && mes >= 1 && mes <= 12)
                ? " AND EXTRACT(MONTH FROM v.fecha_consumo) = " + mes
                : "";

        BigDecimal ahorroContratos = jdbcTemplate.queryForObject(
                """
                SELECT COALESCE(SUM(
                    GREATEST(0, (s.precio_referencial - v.precio_real) * v.cantidad_consumida)
                ), 0)
                FROM logis_vales v
                JOIN suministro s ON TRIM(s.id_suministro) = TRIM(v.id_suministro)
                WHERE v.estado IS TRUE
                  AND v.estado_vale = 3
                  AND v.nrocontrato IS NOT NULL
                  AND EXTRACT(YEAR FROM v.fecha_consumo) = ?
                """ + filtroMes,
                BigDecimal.class,
                anio
        );

        List<Map<String, Object>> porProveedor = jdbcTemplate.queryForList(
                """
                SELECT p.cod_proveedor, p.razon_social, p.direccion, p.latitud, p.longitud,
                       COUNT(v.codigo_vale) AS vales,
                       COALESCE(SUM(v.cantidad_consumida), 0) AS galones,
                       COALESCE(SUM(v.importe), 0) AS importe
                FROM proveedor p
                LEFT JOIN logis_vales v
                  ON TRIM(v.cod_proveedor) = TRIM(p.cod_proveedor)
                 AND v.estado IS TRUE
                 AND v.estado_vale = 3
                 AND EXTRACT(YEAR FROM v.fecha_consumo) = ?
                """ + filtroMes + """
                GROUP BY p.cod_proveedor, p.razon_social, p.direccion, p.latitud, p.longitud
                ORDER BY importe DESC
                """,
                anio
        );

        List<Map<String, Object>> topUnidades = jdbcTemplate.queryForList(
                """
                SELECT u.codigo, u.placa, u.descripcion, u.tipo_vehiculo,
                       COUNT(v.codigo_vale) AS vales,
                       COALESCE(SUM(v.cantidad_consumida), 0) AS galones,
                       COALESCE(SUM(v.importe), 0) AS importe
                FROM logis_unidad_maquinaria u
                JOIN logis_vales v
                  ON v.codigo_unidad = u.codigo
                 AND v.estado IS TRUE
                 AND v.estado_vale = 3
                 AND EXTRACT(YEAR FROM v.fecha_consumo) = ?
                """ + filtroMes + """
                GROUP BY u.codigo, u.placa, u.descripcion, u.tipo_vehiculo
                ORDER BY importe DESC
                """,
                anio
        );

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("ahorroContratos", (ahorroContratos != null ? ahorroContratos : BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP));
        resp.put("porProveedor", porProveedor);
        resp.put("topUnidades", topUnidades);
        return resp;
    }

    private BigDecimal toBd(Object o) {
        if (o == null) return BigDecimal.ZERO;
        if (o instanceof BigDecimal bd) return bd;
        return new BigDecimal(o.toString());
    }

    private Integer toInt(Object o) {
        if (o == null) return null;
        return ((Number) o).intValue();
    }

    private LocalDateTime toLdt(Object o) {
        if (o == null) return null;
        if (o instanceof LocalDateTime ldt) return ldt;
        if (o instanceof Timestamp ts) return ts.toLocalDateTime();
        return null;
    }

    private String trimStr(Object o) {
        return o == null ? "" : o.toString().trim();
    }
}
