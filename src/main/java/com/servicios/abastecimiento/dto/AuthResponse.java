package com.servicios.abastecimiento.dto;

public class AuthResponse {

    private String mensaje;
    private String token;
    private AuthUserResponse usuario;

    public AuthResponse() {
    }

    public AuthResponse(String mensaje, String token, AuthUserResponse usuario) {
        this.mensaje = mensaje;
        this.token = token;
        this.usuario = usuario;
    }

    public String getMensaje() {
        return mensaje;
    }

    public void setMensaje(String mensaje) {
        this.mensaje = mensaje;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public AuthUserResponse getUsuario() {
        return usuario;
    }

    public void setUsuario(AuthUserResponse usuario) {
        this.usuario = usuario;
    }
}
