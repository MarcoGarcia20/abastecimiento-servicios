package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;

@Schema(description = "Solicitud para asociar uno o más vales de combustible a una factura comercial")
public class AsociarFacturaRequest {

    @Schema(description = "Número o identificador entero de la factura comercial emitida por el proveedor", example = "1054")
    @NotNull(message = "El código de la factura es obligatorio")
    @Positive(message = "El código de la factura debe ser un número entero positivo mayor a cero")
    private Integer codigoFactura;

    @Schema(description = "Lista de códigos de vales atendidos a asociar con la factura", example = "[\"2026110003\", \"2026110004\"]")
    @NotEmpty(message = "Debe proporcionar al menos un código de vale para asociar")
    private List<String> codigosVales;

    public AsociarFacturaRequest() {
    }

    public AsociarFacturaRequest(Integer codigoFactura, List<String> codigosVales) {
        this.codigoFactura = codigoFactura;
        this.codigosVales = codigosVales;
    }

    public Integer getCodigoFactura() {
        return codigoFactura;
    }

    public void setCodigoFactura(Integer codigoFactura) {
        this.codigoFactura = codigoFactura;
    }

    public List<String> getCodigosVales() {
        return codigosVales;
    }

    public void setCodigosVales(List<String> codigosVales) {
        this.codigosVales = codigosVales;
    }
}
