package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "trabajador")
public class Trabajador {

    @Id
    @Column(name = "dni", length = 8, nullable = false)
    private String dni;

    @Column(name = "cod_estado")
    private Short codEstado;

    @Column(name = "centro_costo", length = 20, nullable = false)
    private String centroCosto;

    @Column(name = "cod_uni_organizativa", length = 15, nullable = false)
    private String codUniOrganizativa;

    public Trabajador() {
    }

    public String getDni() {
        return dni != null ? dni.trim() : null;
    }

    public void setDni(String dni) {
        this.dni = dni;
    }

    public Short getCodEstado() {
        return codEstado;
    }

    public void setCodEstado(Short codEstado) {
        this.codEstado = codEstado;
    }

    public String getCentroCosto() {
        return centroCosto;
    }

    public void setCentroCosto(String centroCosto) {
        this.centroCosto = centroCosto;
    }

    public String getCodUniOrganizativa() {
        return codUniOrganizativa;
    }

    public void setCodUniOrganizativa(String codUniOrganizativa) {
        this.codUniOrganizativa = codUniOrganizativa;
    }
}
