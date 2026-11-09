
package com.servicios.abastecimiento.dto;

import com.servicios.abastecimiento.model.LogisVales;

import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;
import java.util.List;

@Schema(
        description = "Respuesta detallada de la asociación "
                + "de una factura comercial a vales de combustible"
)
public class AsociarFacturaResponse {

    @Schema(
            description = "Mensaje informativo del resultado "
                    + "de la operación",
            example = "Factura N° 1054 asociada exitosamente a 2 vales"
    )
    private String mensaje;

    @Schema(
            description = "Código de la factura asociada",
            example = "1054"
    )
    private Integer codigoFactura;

    @Schema(
            description = "Cantidad de vales asociados a la factura",
            example = "2"
    )
    private int cantidadVales;

    @Schema(
            description = "Suma de los importes de los vales asociados",
            example = "1072.50"
    )
    private BigDecimal montoTotalFacturado;

    @Schema(
            description = "Lista de códigos de los vales asociados"
    )
    private List<String> codigosValesAsociados;

    @Schema(
            description = "Detalle completo de los vales asociados"
    )
    private List<LogisVales> vales;

    public AsociarFacturaResponse() {
    }

    public AsociarFacturaResponse(
            String mensaje,
            Integer codigoFactura,
            int cantidadVales,
            BigDecimal montoTotalFacturado,
            List<String> codigosValesAsociados,
            List<LogisVales> vales) {

        this.mensaje = mensaje;
        this.codigoFactura = codigoFactura;
        this.cantidadVales = cantidadVales;
        this.montoTotalFacturado = montoTotalFacturado;
        this.codigosValesAsociados = codigosValesAsociados;
        this.vales = vales;
    }

    public String getMensaje() {
        return mensaje;
    }

    public void setMensaje(String mensaje) {
        this.mensaje = mensaje;
    }

    public Integer getCodigoFactura() {
        return codigoFactura;
    }

    public void setCodigoFactura(Integer codigoFactura) {
        this.codigoFactura = codigoFactura;
    }

    public int getCantidadVales() {
        return cantidadVales;
    }

    public void setCantidadVales(int cantidadVales) {
        this.cantidadVales = cantidadVales;
    }

    public BigDecimal getMontoTotalFacturado() {
        return montoTotalFacturado;
    }

    public void setMontoTotalFacturado(
            BigDecimal montoTotalFacturado) {
        this.montoTotalFacturado = montoTotalFacturado;
    }

    public List<String> getCodigosValesAsociados() {
        return codigosValesAsociados;
    }

    public void setCodigosValesAsociados(
            List<String> codigosValesAsociados) {
        this.codigosValesAsociados = codigosValesAsociados;
    }

    public List<LogisVales> getVales() {
        return vales;
    }

    public void setVales(List<LogisVales> vales) {
        this.vales = vales;
    }
}
