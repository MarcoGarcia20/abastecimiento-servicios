
package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "zonal")
public class Zonal {

    @Id
    @Column(name = "id_zona", length = 2, nullable = false)
    private String idZona;

    @Column(name = "nom_zona", length = 100, nullable = false)
    private String nomZona;

    public Zonal() {
    }

    public String getIdZona() {
        return idZona != null ? idZona.trim() : null;
    }

    public void setIdZona(String idZona) {
        this.idZona = idZona;
    }

    public String getNomZona() {
        return nomZona;
    }

    public void setNomZona(String nomZona) {
        this.nomZona = nomZona;
    }
}
