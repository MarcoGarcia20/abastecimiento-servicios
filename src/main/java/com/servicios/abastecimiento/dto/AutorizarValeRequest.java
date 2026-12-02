package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(
    description = "Solicitud para autorizar un vale de combustible por un Jefe"
)
public class AutorizarValeRequest {

    @Schema(
        description = "Código del vale que se desea autorizar",
        example = "2026110001"
    )
    @NotBlank(message = "El código del vale es obligatorio")
    @Size(
        max = 10,
        message = "El código del vale no puede superar 10 caracteres"
    )
    private String codigoVale;

    @Schema(
        description = "DNI del trabajador con cargo JEFE que autoriza el vale (debe ser distinto al chofer emisor)",
        example = "40112233"
    )
    @NotBlank(message = "El DNI del jefe autorizador es obligatorio")
    @Size(
        min = 8,
        max = 8,
        message = "El DNI del jefe autorizador debe tener 8 dígitos"
    )
    private String dniAutorizador;

    @Schema(
        description = "Firma manuscrita digital opcional en formato Data URL PNG (base64)"
    )
    private String firmaAutorizador;

    public AutorizarValeRequest() {
    }

    public AutorizarValeRequest(String codigoVale, String dniAutorizador) {
        this.codigoVale = codigoVale;
        this.dniAutorizador = dniAutorizador;
    }

    public AutorizarValeRequest(String codigoVale, String dniAutorizador, String firmaAutorizador) {
        this.codigoVale = codigoVale;
        this.dniAutorizador = dniAutorizador;
        this.firmaAutorizador = firmaAutorizador;
    }

    public String getCodigoVale() {
        return codigoVale;
    }

    public void setCodigoVale(String codigoVale) {
        this.codigoVale = codigoVale;
    }

    public String getDniAutorizador() {
        return dniAutorizador;
    }

    public void setDniAutorizador(String dniAutorizador) {
        this.dniAutorizador = dniAutorizador;
    }

    public String getFirmaAutorizador() {
        return firmaAutorizador;
    }

    public void setFirmaAutorizador(String firmaAutorizador) {
        this.firmaAutorizador = firmaAutorizador;
    }
}
