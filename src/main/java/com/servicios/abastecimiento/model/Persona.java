package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "persona")
public class Persona {

    @Id
    @Column(name = "codigo_persona", length = 8, nullable = false)
    private String codigoPersona; // DNI

    @Column(name = "nombre", length = 100, nullable = false)
    private String nombre;

    @Column(name = "ap_paterno", length = 100, nullable = false)
    private String apPaterno;

    @Column(name = "ap_materno", length = 100, nullable = false)
    private String apMaterno;

    public Persona() {
    }

    public String getCodigoPersona() {
        return codigoPersona != null ? codigoPersona.trim() : null;
    }

    public void setCodigoPersona(String codigoPersona) {
        this.codigoPersona = codigoPersona;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getApPaterno() {
        return apPaterno;
    }

    public void setApPaterno(String apPaterno) {
        this.apPaterno = apPaterno;
    }

    public String getApMaterno() {
        return apMaterno;
    }

    public void setApMaterno(String apMaterno) {
        this.apMaterno = apMaterno;
    }

    public String getNombreCompleto() {
        return nombre + " " + apPaterno + " " + apMaterno;
    }
}
