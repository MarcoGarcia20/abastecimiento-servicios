package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "unidad_organizativa")
public class UnidadOrganizativa {

    @Id
    @Column(name = "cod_uni_organizativa", length = 15, nullable = false)
    private String codUniOrganizativa;

    @Column(name = "unidad_organizativa", length = 150, nullable = false)
    private String unidadOrganizativa;

    @Column(name = "estado")
    private Short estado;

    public UnidadOrganizativa() {
    }

    public String getCodUniOrganizativa() {
        return codUniOrganizativa != null ? codUniOrganizativa.trim() : null;
    }

    public void setCodUniOrganizativa(String codUniOrganizativa) {
        this.codUniOrganizativa = codUniOrganizativa;
    }

    public String getUnidadOrganizativa() {
        return unidadOrganizativa;
    }

    public void setUnidadOrganizativa(String unidadOrganizativa) {
        this.unidadOrganizativa = unidadOrganizativa;
    }

    public Short getEstado() {
        return estado;
    }

    public void setEstado(Short estado) {
        this.estado = estado;
    }
}
