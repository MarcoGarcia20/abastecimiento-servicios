package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "logis_contrato_detalle")
public class LogisContratoDetalle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_detalle")
    private Integer idDetalle;

    @Column(name = "cod_contrato", length = 10, nullable = false)
    private String codContrato;

    @Column(name = "id_suministro", length = 15, nullable = false)
    private String idSuministro;

    @Column(name = "precio_contrato", precision = 14, scale = 2, nullable = false)
    private BigDecimal precioContrato;

    @Column(name = "estado")
    private Boolean estado = true;

    public LogisContratoDetalle() {
    }

    public Integer getIdDetalle() {
        return idDetalle;
    }

    public void setIdDetalle(Integer idDetalle) {
        this.idDetalle = idDetalle;
    }

    public String getCodContrato() {
        return codContrato != null ? codContrato.trim() : null;
    }

    public void setCodContrato(String codContrato) {
        this.codContrato = codContrato;
    }

    public String getIdSuministro() {
        return idSuministro != null ? idSuministro.trim() : null;
    }

    public void setIdSuministro(String idSuministro) {
        this.idSuministro = idSuministro;
    }

    public BigDecimal getPrecioContrato() {
        return precioContrato;
    }

    public void setPrecioContrato(BigDecimal precioContrato) {
        this.precioContrato = precioContrato;
    }

    public Boolean getEstado() {
        return estado;
    }

    public void setEstado(Boolean estado) {
        this.estado = estado;
    }
}
