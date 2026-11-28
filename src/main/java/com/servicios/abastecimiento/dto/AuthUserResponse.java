package com.servicios.abastecimiento.dto;

import java.util.List;

public class AuthUserResponse {

    private String dni;
    private String nombreCompleto;
    private String correo;
    private String codCargo;
    private String nombreCargo;
    private List<String> permisos;

    public AuthUserResponse() {
    }

    public AuthUserResponse(
            String dni,
            String nombreCompleto,
            String correo,
            String codCargo,
            String nombreCargo,
            List<String> permisos) {
        this.dni = dni;
        this.nombreCompleto = nombreCompleto;
        this.correo = correo;
        this.codCargo = codCargo;
        this.nombreCargo = nombreCargo;
        this.permisos = permisos;
    }

    public String getDni() {
        return dni;
    }

    public void setDni(String dni) {
        this.dni = dni;
    }

    public String getNombreCompleto() {
        return nombreCompleto;
    }

    public void setNombreCompleto(String nombreCompleto) {
        this.nombreCompleto = nombreCompleto;
    }

    public String getCorreo() {
        return correo;
    }

    public void setCorreo(String correo) {
        this.correo = correo;
    }

    public String getCodCargo() {
        return codCargo;
    }

    public void setCodCargo(String codCargo) {
        this.codCargo = codCargo;
    }

    public String getNombreCargo() {
        return nombreCargo;
    }

    public void setNombreCargo(String nombreCargo) {
        this.nombreCargo = nombreCargo;
    }

    public List<String> getPermisos() {
        return permisos;
    }

    public void setPermisos(List<String> permisos) {
        this.permisos = permisos;
    }
}
