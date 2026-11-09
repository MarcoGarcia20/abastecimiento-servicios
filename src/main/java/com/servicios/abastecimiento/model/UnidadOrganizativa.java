
package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "unidad_organizativa")
public class UnidadOrganizativa {

    @Id
    @Column(name = "cod_uni_organizativa", length = 10, nullable = false)
    private String codUniOrganizativa;

    @Column(name = "unidad_organizativa", length = 150, nullable = false)
    private String unidadOrganizativa;

    @Column(name = "estado")
    private Boolean estado = true;

    public UnidadOrganizativa() {
    }

    public String getCodUniOrganizativa() {
        return codUniOrganizativa != null
                ? codUniOrganizativa.trim()
                : null;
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

    public Boolean getEstado() {
        return estado;
    }

    public void setEstado(Boolean estado) {
        this.estado = estado;
    }
}
