package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "suministro")
public class Suministro {

    @Id
    @Column(name = "id_suministro", length = 15, nullable = false)
    private String idSuministro;

    @Column(name = "descripcion", length = 100, nullable = false)
    private String descripcion;

    @Column(name = "unidad_medida", length = 20, nullable = false)
    private String unidadMedida = "GALON";

    @Column(name = "precio_referencial", precision = 14, scale = 2, nullable = false)
    private BigDecimal precioReferencial;

    @Column(name = "estado")
    private Boolean estado = true;

    public Suministro() {
    }

    public String getIdSuministro() {
        return idSuministro != null ? idSuministro.trim() : null;
    }

    public void setIdSuministro(String idSuministro) {
        this.idSuministro = idSuministro;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public String getUnidadMedida() {
        return unidadMedida;
    }

    public void setUnidadMedida(String unidadMedida) {
        this.unidadMedida = unidadMedida;
    }

    public BigDecimal getPrecioReferencial() {
        return precioReferencial;
    }

    public void setPrecioReferencial(BigDecimal precioReferencial) {
        this.precioReferencial = precioReferencial;
    }

    public Boolean getEstado() {
        return estado;
    }

    public void setEstado(Boolean estado) {
        this.estado = estado;
    }
}
