
package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Schema(
    description = "Resultado del registro "
            + "de atención del vale"
)
public class RegistrarAtencionResponse {

    private String mensaje;
    private String codigoVale;
    private Integer estadoAnterior;
    private Integer estadoActual;
    private BigDecimal cantidadEmitida;
    private BigDecimal cantidadConsumida;
    private BigDecimal precioReal;
    private BigDecimal importe;
    private String ticket;
    private Boolean estadoComprobante;
    private LocalDateTime fechaConsumo;
    private LocalDateTime fechaOperacionAutorizacion;

    public RegistrarAtencionResponse() {
    }

    public RegistrarAtencionResponse(
            String mensaje,
            String codigoVale,
            Integer estadoAnterior,
            Integer estadoActual,
            BigDecimal cantidadEmitida,
            BigDecimal cantidadConsumida,
            BigDecimal precioReal,
            BigDecimal importe,
            String ticket,
            Boolean estadoComprobante,
            LocalDateTime fechaConsumo,
            LocalDateTime fechaOperacionAutorizacion) {

        this.mensaje = mensaje;
        this.codigoVale = codigoVale;
        this.estadoAnterior = estadoAnterior;
        this.estadoActual = estadoActual;
        this.cantidadEmitida = cantidadEmitida;
        this.cantidadConsumida = cantidadConsumida;
        this.precioReal = precioReal;
        this.importe = importe;
        this.ticket = ticket;
        this.estadoComprobante = estadoComprobante;
        this.fechaConsumo = fechaConsumo;
        this.fechaOperacionAutorizacion =
                fechaOperacionAutorizacion;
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

    public Integer getEstadoAnterior() {
        return estadoAnterior;
    }

    public void setEstadoAnterior(Integer estadoAnterior) {
        this.estadoAnterior = estadoAnterior;
    }

    public Integer getEstadoActual() {
        return estadoActual;
    }

    public void setEstadoActual(Integer estadoActual) {
        this.estadoActual = estadoActual;
    }

    public BigDecimal getCantidadEmitida() {
        return cantidadEmitida;
    }

    public void setCantidadEmitida(
            BigDecimal cantidadEmitida) {
        this.cantidadEmitida = cantidadEmitida;
    }

    public BigDecimal getCantidadConsumida() {
        return cantidadConsumida;
    }

    public void setCantidadConsumida(
            BigDecimal cantidadConsumida) {
        this.cantidadConsumida = cantidadConsumida;
    }

    public BigDecimal getPrecioReal() {
        return precioReal;
    }

    public void setPrecioReal(BigDecimal precioReal) {
        this.precioReal = precioReal;
    }

    public BigDecimal getImporte() {
        return importe;
    }

    public void setImporte(BigDecimal importe) {
        this.importe = importe;
    }

    public String getTicket() {
        return ticket;
    }

    public void setTicket(String ticket) {
        this.ticket = ticket;
    }

    public Boolean getEstadoComprobante() {
        return estadoComprobante;
    }

    public void setEstadoComprobante(
            Boolean estadoComprobante) {
        this.estadoComprobante = estadoComprobante;
    }

    public LocalDateTime getFechaConsumo() {
        return fechaConsumo;
    }

    public void setFechaConsumo(
            LocalDateTime fechaConsumo) {
        this.fechaConsumo = fechaConsumo;
    }

    public LocalDateTime getFechaOperacionAutorizacion() {
        return fechaOperacionAutorizacion;
    }

    public void setFechaOperacionAutorizacion(
            LocalDateTime fechaOperacionAutorizacion) {
        this.fechaOperacionAutorizacion =
                fechaOperacionAutorizacion;
    }
}
