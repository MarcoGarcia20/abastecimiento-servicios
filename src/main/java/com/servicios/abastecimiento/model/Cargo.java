package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "cargo")
public class Cargo {

    @Id
    @Column(name = "cod_cargo", length = 20, nullable = false)
    private String codCargo;

    @Column(name = "nombre", length = 100, nullable = false)
    private String nombre;

    @Column(name = "nivel_jerarquia", nullable = false)
    private Short nivelJerarquia = 1;

    @Column(name = "estado")
    private Boolean estado = true;

    public Cargo() {
    }

    public String getCodCargo() {
        return codCargo != null ? codCargo.trim() : null;
    }

    public void setCodCargo(String codCargo) {
        this.codCargo = codCargo;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public Short getNivelJerarquia() {
        return nivelJerarquia;
    }

    public void setNivelJerarquia(Short nivelJerarquia) {
        this.nivelJerarquia = nivelJerarquia;
    }

    public Boolean getEstado() {
        return estado;
    }

    public void setEstado(Boolean estado) {
        this.estado = estado;
    }
}
