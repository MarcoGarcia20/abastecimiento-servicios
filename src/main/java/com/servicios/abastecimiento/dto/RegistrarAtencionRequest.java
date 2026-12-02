package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Schema(
    description = "Solicitud para registrar la atención de un vale autorizado (el ticket se genera automáticamente en el sistema)"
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
        description = "Cantidad real de galones consumidos (si es menor a la autorizada, el vale igual se cierra en estado 3 = USADO)",
        example = "15.00"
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
        message = "La cantidad admite hasta 12 dígitos enteros y 2 decimales"
    )
    private BigDecimal cantidadConsumida;

    @Schema(
        description = "Precio real por galón (Opcional: si tiene contrato se toma del contrato; si no se envía, se toma de la lista de precios del suministro)",
        example = "17.80"
    )
    private BigDecimal precioReal;

    @Schema(
        description = "Lectura del odómetro del vehículo al momento del abastecimiento (opcional)",
        example = "44520.5"
    )
    private BigDecimal kilometraje;

    @Schema(
        description = "Evidencia fotográfica comprimida del surtidor/voucher en Data URL base64 (opcional)"
    )
    private String evidenciaFoto;

    public RegistrarAtencionRequest() {
    }

    public RegistrarAtencionRequest(
            String codigoVale,
            BigDecimal cantidadConsumida,
            BigDecimal precioReal) {

        this.codigoVale = codigoVale;
        this.cantidadConsumida = cantidadConsumida;
        this.precioReal = precioReal;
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

    public BigDecimal getKilometraje() {
        return kilometraje;
    }

    public void setKilometraje(BigDecimal kilometraje) {
        this.kilometraje = kilometraje;
    }

    public String getEvidenciaFoto() {
        return evidenciaFoto;
    }

    public void setEvidenciaFoto(String evidenciaFoto) {
        this.evidenciaFoto = evidenciaFoto;
    }
}
