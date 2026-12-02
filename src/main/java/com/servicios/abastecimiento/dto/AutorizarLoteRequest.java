package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

@Schema(description = "Solicitud para autorizar múltiples vales emitidos en lote")
public class AutorizarLoteRequest {

    @NotEmpty(message = "Debe seleccionar al menos un vale para autorizar")
    private List<String> codigosVales;

    @NotBlank(message = "El DNI del jefe autorizador es obligatorio")
    @Size(min = 8, max = 8, message = "El DNI del autorizador debe tener 8 dígitos")
    private String dniAutorizador;

    private String firmaAutorizador;

    public List<String> getCodigosVales() {
        return codigosVales;
    }

    public void setCodigosVales(List<String> codigosVales) {
        this.codigosVales = codigosVales;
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
