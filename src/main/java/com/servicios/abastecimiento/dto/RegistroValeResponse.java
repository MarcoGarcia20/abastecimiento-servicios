
package com.servicios.abastecimiento.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class RegistroValeResponse {

    private String mensaje;
    private String codigoVale;
    private Integer estadoVale;
    private LocalDateTime fechaEmision;
    private BigDecimal cantidadEmitida;
    private BigDecimal precio;

    public RegistroValeResponse() {
    }

    public RegistroValeResponse(
            String mensaje,
            String codigoVale,
            Integer estadoVale,
            LocalDateTime fechaEmision,
            BigDecimal cantidadEmitida,
            BigDecimal precio) {

        this.mensaje = mensaje;
        this.codigoVale = codigoVale;
        this.estadoVale = estadoVale;
        this.fechaEmision = fechaEmision;
        this.cantidadEmitida = cantidadEmitida;
        this.precio = precio;
    }

    public String getMensaje() {
        return mensaje;
    }

    public void setMensaje(String mensaje) {
        this.mensaje = mensaje;
    }

    public String getCodigoVale() {
        return codigoVale;
    }

    public void setCodigoVale(String codigoVale) {
        this.codigoVale = codigoVale;
    }

    public Integer getEstadoVale() {
        return estadoVale;
    }

    public void setEstadoVale(Integer estadoVale) {
        this.estadoVale = estadoVale;
    }

    public LocalDateTime getFechaEmision() {
        return fechaEmision;
    }

    public void setFechaEmision(LocalDateTime fechaEmision) {
        this.fechaEmision = fechaEmision;
    }

    public BigDecimal getCantidadEmitida() {
        return cantidadEmitida;
    }

    public void setCantidadEmitida(BigDecimal cantidadEmitida) {
        this.cantidadEmitida = cantidadEmitida;
    }

    public BigDecimal getPrecio() {
        return precio;
    }

    public void setPrecio(BigDecimal precio) {
        this.precio = precio;
    }
}
