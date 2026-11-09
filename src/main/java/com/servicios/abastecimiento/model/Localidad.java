
package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "localidad")
public class Localidad {

    @Id
    @Column(name = "id_localidad", length = 2, nullable = false)
    private String idLocalidad;

    @Column(name = "nom_localidad", length = 100, nullable = false)
    private String nomLocalidad;

    @Column(name = "id_zona", length = 2, nullable = false)
    private String idZona;

    public Localidad() {
    }

    public String getIdLocalidad() {
        return idLocalidad != null ? idLocalidad.trim() : null;
    }

    public void setIdLocalidad(String idLocalidad) {
        this.idLocalidad = idLocalidad;
    }

    public String getNomLocalidad() {
        return nomLocalidad;
    }

    public void setNomLocalidad(String nomLocalidad) {
        this.nomLocalidad = nomLocalidad;
    }

    public String getIdZona() {
        return idZona != null ? idZona.trim() : null;
    }

    public void setIdZona(String idZona) {
        this.idZona = idZona;
    }
}
