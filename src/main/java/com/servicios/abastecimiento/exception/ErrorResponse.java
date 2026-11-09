
package com.servicios.abastecimiento.exception;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;
import java.util.Map;

@Schema(
        description = "Estructura estándar de respuesta "
                + "para errores de la API"
)
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ErrorResponse {

    @Schema(
            description = "Fecha y hora del error",
            example = "2026-11-08 14:30:00"
    )
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime timestamp;

    @Schema(
            description = "Código de estado HTTP",
            example = "400"
    )
    private int status;

    @Schema(
            description = "Categoría del error",
            example = "Bad Request"
    )
    private String error;

    @Schema(
            description = "Mensaje descriptivo del error"
    )
    private String mensaje;

    @Schema(
            description = "Ruta de la petición",
            example = "/api/vales/asociar-factura"
    )
    private String ruta;

    @Schema(
            description = "Errores de validación por campo"
    )
    private Map<String, String> erroresValidacion;

    public ErrorResponse() {
        this.timestamp = LocalDateTime.now();
    }

    public ErrorResponse(
            int status,
            String error,
            String mensaje,
            String ruta) {

        this.timestamp = LocalDateTime.now();
        this.status = status;
        this.error = error;
        this.mensaje = mensaje;
        this.ruta = ruta;
    }

    public ErrorResponse(
            int status,
            String error,
            String mensaje,
            String ruta,
            Map<String, String> erroresValidacion) {

        this(status, error, mensaje, ruta);
        this.erroresValidacion = erroresValidacion;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public int getStatus() {
        return status;
    }

    public void setStatus(int status) {
        this.status = status;
    }

    public String getError() {
        return error;
    }

    public void setError(String error) {
        this.error = error;
    }

    public String getMensaje() {
        return mensaje;
    }

    public void setMensaje(String mensaje) {
        this.mensaje = mensaje;
    }

    public String getRuta() {
        return ruta;
    }

    public void setRuta(String ruta) {
        this.ruta = ruta;
    }

    public Map<String, String> getErroresValidacion() {
        return erroresValidacion;
    }

    public void setErroresValidacion(
            Map<String, String> erroresValidacion) {

        this.erroresValidacion = erroresValidacion;
    }
}
