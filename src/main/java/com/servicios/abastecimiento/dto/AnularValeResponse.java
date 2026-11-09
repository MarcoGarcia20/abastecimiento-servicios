
package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(
    description = "Resultado de la anulación de un vale"
)
public class AnularValeResponse {

    private String mensaje;
    private String codigoVale;
    private Integer estadoAnterior;
    private Integer estadoActual;
    private String descripcionEstado;
    private String observacionAnulacion;
    private LocalDateTime fechaAnulacion;

    public AnularValeResponse() {
    }

    public AnularValeResponse(
            String mensaje,
            String codigoVale,
            Integer estadoAnterior,
            Integer estadoActual,
            String descripcionEstado,
            String observacionAnulacion,
            LocalDateTime fechaAnulacion) {

        this.mensaje = mensaje;
        this.codigoVale = codigoVale;
        this.estadoAnterior = estadoAnterior;
        this.estadoActual = estadoActual;
        this.descripcionEstado = descripcionEstado;
        this.observacionAnulacion = observacionAnulacion;
        this.fechaAnulacion = fechaAnulacion;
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

    public String getObservacionAnulacion() {
        return observacionAnulacion;
    }

    public void setObservacionAnulacion(
            String observacionAnulacion) {
        this.observacionAnulacion = observacionAnulacion;
    }

    public LocalDateTime getFechaAnulacion() {
        return fechaAnulacion;
    }

    public void setFechaAnulacion(
            LocalDateTime fechaAnulacion) {
        this.fechaAnulacion = fechaAnulacion;
    }
}
