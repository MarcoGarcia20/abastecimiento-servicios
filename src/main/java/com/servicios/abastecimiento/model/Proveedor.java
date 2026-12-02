package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "proveedor")
public class Proveedor {

    @Id
    @Column(name = "cod_proveedor", length = 11, nullable = false)
    private String codProveedor;

    @Column(name = "razon_social", length = 250, nullable = false)
    private String razonSocial;

    @Column(name = "latitud", precision = 10, scale = 7)
    private BigDecimal latitud;

    @Column(name = "longitud", precision = 10, scale = 7)
    private BigDecimal longitud;

    @Column(name = "direccion", length = 250)
    private String direccion;

    @Column(name = "cod_zonal", length = 2)
    private String codZonal;

    @Column(name = "cod_localidad", length = 2)
    private String codLocalidad;

    public Proveedor() {
    }

    public Proveedor(String codProveedor, String razonSocial) {
        this.codProveedor = codProveedor;
        this.razonSocial = razonSocial;
    }

    public String getCodProveedor() {
        return codProveedor != null ? codProveedor.trim() : null;
    }

    public void setCodProveedor(String codProveedor) {
        this.codProveedor = codProveedor;
    }

    public String getRazonSocial() {
        return razonSocial;
    }

    public void setRazonSocial(String razonSocial) {
        this.razonSocial = razonSocial;
    }

    public BigDecimal getLatitud() {
        return latitud;
    }

    public void setLatitud(BigDecimal latitud) {
        this.latitud = latitud;
    }

    public BigDecimal getLongitud() {
        return longitud;
    }

    public void setLongitud(BigDecimal longitud) {
        this.longitud = longitud;
    }

    public String getDireccion() {
        return direccion;
    }

    public void setDireccion(String direccion) {
        this.direccion = direccion;
    }

    public String getCodZonal() {
        return codZonal != null ? codZonal.trim() : null;
    }

    public void setCodZonal(String codZonal) {
        this.codZonal = codZonal;
    }

    public String getCodLocalidad() {
        return codLocalidad != null ? codLocalidad.trim() : null;
    }

    public void setCodLocalidad(String codLocalidad) {
        this.codLocalidad = codLocalidad;
    }
}
