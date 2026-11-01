package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "proveedor")
public class Proveedor {

    @Id
    @Column(name = "cod_proveedor", length = 11, nullable = false)
    private String codProveedor; // RUC

    @Column(name = "razon_social", length = 150, nullable = false)
    private String razonSocial;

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
}
