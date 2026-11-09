
package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Schema(
    description = "Solicitud para registrar la atención "
            + "de un vale de combustible"
)
public class RegistrarAtencionRequest {

    @Schema(
        description = "Código del vale autorizado",
        example = "2026110002"
    )
    @NotBlank(
        message = "El código del vale es obligatorio"
    )
    @Size(
        max = 10,
        message = "El código no puede superar 10 caracteres"
    )
    private String codigoVale;

    @Schema(
        description = "Cantidad real de galones consumidos",
        example = "8.50"
    )
    @NotNull(
        message = "La cantidad consumida es obligatoria"
    )
    @DecimalMin(
        value = "0.01",
        message = "La cantidad debe ser mayor que cero"
    )
    @Digits(
        integer = 12,
        fraction = 2,
        message = "La cantidad admite hasta 12 dígitos "
                + "enteros y 2 decimales"
    )
    private BigDecimal cantidadConsumida;

    @Schema(
        description = "Precio real por galón",
        example = "18.50"
    )
    @NotNull(
        message = "El precio real es obligatorio"
    )
    @DecimalMin(
        value = "0.01",
        message = "El precio debe ser mayor que cero"
    )
    @Digits(
        integer = 12,
        fraction = 2,
        message = "El precio admite hasta 12 dígitos "
                + "enteros y 2 decimales"
    )
    private BigDecimal precioReal;

    @Schema(
        description = "Número de ticket del grifo",
        example = "TCK-00125"
    )
    @Size(
        max = 15,
        message = "El ticket no puede superar 15 caracteres"
    )
    private String ticket;

    public RegistrarAtencionRequest() {
    }

    public RegistrarAtencionRequest(
            String codigoVale,
            BigDecimal cantidadConsumida,
            BigDecimal precioReal,
            String ticket) {

        this.codigoVale = codigoVale;
        this.cantidadConsumida = cantidadConsumida;
        this.precioReal = precioReal;
        this.ticket = ticket;
    }

    public String getCodigoVale() {
        return codigoVale;
    }

    public void setCodigoVale(String codigoVale) {
        this.codigoVale = codigoVale;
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

    public String getTicket() {
        return ticket;
    }

    public void setTicket(String ticket) {
        this.ticket = ticket;
    }
}
