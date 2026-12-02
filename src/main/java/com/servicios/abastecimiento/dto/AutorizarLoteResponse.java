package com.servicios.abastecimiento.dto;

import java.util.List;

public class AutorizarLoteResponse {

    private String mensaje;
    private int cantidadAutorizados;
    private String usuarioAutoriza;
    private List<String> codigosAutorizados;

    public AutorizarLoteResponse(
            String mensaje,
            int cantidadAutorizados,
            String usuarioAutoriza,
            List<String> codigosAutorizados) {
        this.mensaje = mensaje;
        this.cantidadAutorizados = cantidadAutorizados;
        this.usuarioAutoriza = usuarioAutoriza;
        this.codigosAutorizados = codigosAutorizados;
    }

    public String getMensaje() {
        return mensaje;
    }

    public int getCantidadAutorizados() {
        return cantidadAutorizados;
    }

    public String getUsuarioAutoriza() {
        return usuarioAutoriza;
    }

    public List<String> getCodigosAutorizados() {
        return codigosAutorizados;
    }
}
