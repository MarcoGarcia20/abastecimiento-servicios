
package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;

@Schema(
        description = "Resultado de consulta de gastos "
                + "de combustible por periodo o suministro"
)
public class GastoConsultaResponse {

    private Integer anio;
    private Integer mes;
    private String idSuministro;
    private Long cantidadVales;
    private BigDecimal galonesConsumidos;
    private BigDecimal importeTotal;

    public GastoConsultaResponse() {
    }

    public GastoConsultaResponse(
            Integer anio,
            Integer mes,
            String idSuministro,
            Long cantidadVales,
            BigDecimal galonesConsumidos,
            BigDecimal importeTotal) {

        this.anio = anio;
        this.mes = mes;
        this.idSuministro = idSuministro;
        this.cantidadVales = cantidadVales;
        this.galonesConsumidos = galonesConsumidos;
        this.importeTotal = importeTotal;
    }

    public Integer getAnio() {
        return anio;
    }

    public void setAnio(Integer anio) {
        this.anio = anio;
    }

    public Integer getMes() {
        return mes;
    }

    public void setMes(Integer mes) {
        this.mes = mes;
    }

    public String getIdSuministro() {
        return idSuministro;
    }

    public void setIdSuministro(String idSuministro) {
        this.idSuministro = idSuministro;
    }

    public Long getCantidadVales() {
        return cantidadVales;
    }

    public void setCantidadVales(Long cantidadVales) {
        this.cantidadVales = cantidadVales;
    }

    public BigDecimal getGalonesConsumidos() {
        return galonesConsumidos;
    }

    public void setGalonesConsumidos(
            BigDecimal galonesConsumidos) {
        this.galonesConsumidos = galonesConsumidos;
    }

    public BigDecimal getImporteTotal() {
        return importeTotal;
    }

    public void setImporteTotal(BigDecimal importeTotal) {
        this.importeTotal = importeTotal;
    }
}
