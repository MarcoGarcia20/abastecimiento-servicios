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

    @Column(name = "codigo_persona", nullable = false)
    private Integer codigoPersona;

    @Column(name = "cod_cargo", length = 20, nullable = false)
    private String codCargo = "CHOFER";

    @Column(name = "cod_estado")
    private Boolean codEstado = true;

    @Column(name = "centro_costo", length = 15)
    private String centroCosto;

    @Column(name = "cod_uni_organizativa", length = 10)
    private String codUniOrganizativa;

    public Trabajador() {
    }

    public String getDni() {
        return dni != null ? dni.trim() : null;
    }

    public void setDni(String dni) {
        this.dni = dni;
    }

    public Integer getCodigoPersona() {
        return codigoPersona;
    }

    public void setCodigoPersona(Integer codigoPersona) {
        this.codigoPersona = codigoPersona;
    }

    public String getCodCargo() {
        return codCargo != null ? codCargo.trim() : null;
    }

    public void setCodCargo(String codCargo) {
        this.codCargo = codCargo;
    }

    public Boolean getCodEstado() {
        return codEstado;
    }

    public void setCodEstado(Boolean codEstado) {
        this.codEstado = codEstado;
    }

    public String getCentroCosto() {
        return centroCosto != null ? centroCosto.trim() : null;
    }

    public void setCentroCosto(String centroCosto) {
        this.centroCosto = centroCosto;
    }

    public String getCodUniOrganizativa() {
        return codUniOrganizativa != null
                ? codUniOrganizativa.trim()
                : null;
    }

    public void setCodUniOrganizativa(String codUniOrganizativa) {
        this.codUniOrganizativa = codUniOrganizativa;
    }
}
