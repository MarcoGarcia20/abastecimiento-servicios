
package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(
    description = "Solicitud para autorizar un vale de combustible"
)
public class AutorizarValeRequest {

    @Schema(
        description = "Código del vale que se desea autorizar",
        example = "2026110002"
    )
    @NotBlank(message = "El código del vale es obligatorio")
    @Size(
        max = 10,
        message = "El código del vale no puede superar 10 caracteres"
    )
    private String codigoVale;

    public AutorizarValeRequest() {
    }

    public AutorizarValeRequest(String codigoVale) {
        this.codigoVale = codigoVale;
    }

    public String getCodigoVale() {
        return codigoVale;
    }

    public void setCodigoVale(String codigoVale) {
        this.codigoVale = codigoVale;
    }
}
