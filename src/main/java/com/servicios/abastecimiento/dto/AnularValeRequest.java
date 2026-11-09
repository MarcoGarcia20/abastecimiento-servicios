
package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(
    description = "Solicitud para anular un vale de combustible"
)
public class AnularValeRequest {

    @Schema(
        description = "Código del vale que será anulado",
        example = "2026110003"
    )
    @NotBlank(
        message = "El código del vale es obligatorio"
    )
    @Size(
        max = 10,
        message = "El código del vale no puede superar 10 caracteres"
    )
    private String codigoVale;

    @Schema(
        description = "Motivo de la anulación",
        example = "La unidad móvil no realizará el recorrido programado"
    )
    @NotBlank(
        message = "El motivo de anulación es obligatorio"
    )
    private String observacionAnulacion;

    public AnularValeRequest() {
    }

    public AnularValeRequest(
            String codigoVale,
            String observacionAnulacion) {

        this.codigoVale = codigoVale;
        this.observacionAnulacion = observacionAnulacion;
    }

    public String getCodigoVale() {
        return codigoVale;
    }

    public void setCodigoVale(String codigoVale) {
        this.codigoVale = codigoVale;
    }

    public String getObservacionAnulacion() {
        return observacionAnulacion;
    }

    public void setObservacionAnulacion(
            String observacionAnulacion) {
        this.observacionAnulacion = observacionAnulacion;
    }
}
