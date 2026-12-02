package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "centro_costo")
public class CentroCosto {

    @Id
    @Column(name = "cod_centro_costo", length = 15, nullable = false)
    private String codCentroCosto;

    @Column(name = "descripcion", length = 200, nullable = false)
    private String descripcion;

    @Column(name = "presupuesto_mensual", precision = 14, scale = 2)
    private BigDecimal presupuestoMensual;

    public CentroCosto() {
    }

    public String getCodCentroCosto() {
        return codCentroCosto != null ? codCentroCosto.trim() : null;
    }

    public void setCodCentroCosto(String codCentroCosto) {
        this.codCentroCosto = codCentroCosto;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public BigDecimal getPresupuestoMensual() {
        return presupuestoMensual;
    }

    public void setPresupuestoMensual(BigDecimal presupuestoMensual) {
        this.presupuestoMensual = presupuestoMensual;
    }
}
