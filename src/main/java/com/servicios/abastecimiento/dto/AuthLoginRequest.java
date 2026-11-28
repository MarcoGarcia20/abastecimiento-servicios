package com.servicios.abastecimiento.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthLoginRequest {

    @NotBlank(message = "Ingresa tu DNI o correo electrónico")
    @Size(max = 150)
    private String identificador;

    @NotBlank(message = "Ingresa tu contraseña")
    @Size(min = 4, max = 100)
    private String password;

    public AuthLoginRequest() {
    }

    public String getIdentificador() {
        return identificador;
    }

    public void setIdentificador(String identificador) {
        this.identificador = identificador;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
