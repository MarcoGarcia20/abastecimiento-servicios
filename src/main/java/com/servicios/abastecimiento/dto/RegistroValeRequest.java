package com.servicios.abastecimiento.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public class RegistroValeRequest {

    @NotBlank(message = "La zonal es obligatoria")
    @Size(max = 2)
    private String codZonal;

    @NotBlank(message = "La localidad es obligatoria")
    @Size(max = 2)
    private String codLocalidad;

    @NotBlank(message = "El proveedor es obligatorio")
    @Size(min = 11, max = 11)
    private String codProveedor;

    // Puede enviarse "S/C" o dejarse vacío.
    @Size(max = 10)
    private String nroContrato;

    @NotBlank(message = "El DNI del trabajador (Chofer Operativo) es obligatorio")
    @Size(min = 8, max = 8)
    private String codTrabajador;

    @NotBlank(message = "El suministro es obligatorio")
    @Size(max = 15)
    private String idSuministro;

    @NotNull(message = "La cantidad emitida es obligatoria")
    @DecimalMin(value = "0.01",
            message = "La cantidad debe ser mayor que cero")
    private BigDecimal cantidadEmitida;

    // Opcional: El sistema obtiene el precio automáticamente del contrato o de la lista de precios del suministro.
    private BigDecimal precio;

    @NotBlank(message = "El centro de costo es obligatorio")
    @Size(max = 15)
    private String codCentrocosto;

    @NotNull(message = "La unidad móvil es obligatoria")
    @Positive(message = "El código de unidad debe ser positivo")
    private Integer codigoUnidad;

    private String observacion;

    private String firmaChofer;

    public RegistroValeRequest() {
    }

    public String getCodZonal() {
        return codZonal;
    }

    public void setCodZonal(String codZonal) {
        this.codZonal = codZonal;
    }

    public String getCodLocalidad() {
        return codLocalidad;
    }

    public void setCodLocalidad(String codLocalidad) {
        this.codLocalidad = codLocalidad;
    }

    public String getCodProveedor() {
        return codProveedor;
    }

    public void setCodProveedor(String codProveedor) {
        this.codProveedor = codProveedor;
    }

    public String getNroContrato() {
        return nroContrato;
    }

    public void setNroContrato(String nroContrato) {
        this.nroContrato = nroContrato;
    }

    public String getCodTrabajador() {
        return codTrabajador;
    }

    public void setCodTrabajador(String codTrabajador) {
        this.codTrabajador = codTrabajador;
    }

    public String getIdSuministro() {
        return idSuministro;
    }

    public void setIdSuministro(String idSuministro) {
        this.idSuministro = idSuministro;
    }

    public BigDecimal getCantidadEmitida() {
        return cantidadEmitida;
    }

    public void setCantidadEmitida(BigDecimal cantidadEmitida) {
        this.cantidadEmitida = cantidadEmitida;
    }

    public BigDecimal getPrecio() {
        return precio;
    }

    public void setPrecio(BigDecimal precio) {
        this.precio = precio;
    }

    public String getCodCentrocosto() {
        return codCentrocosto;
    }

    public void setCodCentrocosto(String codCentrocosto) {
        this.codCentrocosto = codCentrocosto;
    }

    public Integer getCodigoUnidad() {
        return codigoUnidad;
    }

    public void setCodigoUnidad(Integer codigoUnidad) {
        this.codigoUnidad = codigoUnidad;
    }

    public String getObservacion() {
        return observacion;
    }

    public void setObservacion(String observacion) {
        this.observacion = observacion;
    }

    public String getFirmaChofer() {
        return firmaChofer;
    }

    public void setFirmaChofer(String firmaChofer) {
        this.firmaChofer = firmaChofer;
    }
}
