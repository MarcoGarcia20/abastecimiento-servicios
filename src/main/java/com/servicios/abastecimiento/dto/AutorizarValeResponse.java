
package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(
    description = "Resultado de la autorización de un vale"
)
public class AutorizarValeResponse {

    private String mensaje;
    private String codigoVale;
    private Integer estadoAnterior;
    private Integer estadoActual;
    private String descripcionEstado;
    private LocalDateTime fechaEmision;

    public AutorizarValeResponse() {
    }

    public AutorizarValeResponse(
            String mensaje,
            String codigoVale,
            Integer estadoAnterior,
            Integer estadoActual,
            String descripcionEstado,
            LocalDateTime fechaEmision) {

        this.mensaje = mensaje;
        this.codigoVale = codigoVale;
        this.estadoAnterior = estadoAnterior;
        this.estadoActual = estadoActual;
        this.descripcionEstado = descripcionEstado;
        this.fechaEmision = fechaEmision;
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

    public String getDescripcionEstado() {
        return descripcionEstado;
    }

    public void setDescripcionEstado(String descripcionEstado) {
        this.descripcionEstado = descripcionEstado;
    }

    public LocalDateTime getFechaEmision() {
        return fechaEmision;
    }

    public void setFechaEmision(LocalDateTime fechaEmision) {
        this.fechaEmision = fechaEmision;
    }
}
