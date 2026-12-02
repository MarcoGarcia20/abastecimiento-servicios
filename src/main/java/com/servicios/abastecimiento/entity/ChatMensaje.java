package com.servicios.abastecimiento.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "chat_mensajes")
public class ChatMensaje {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_mensaje")
    private Long idMensaje;

    @Column(name = "canal", nullable = false, length = 30)
    private String canal = "general";

    @Column(name = "remitente_dni", nullable = false, length = 8)
    private String remitenteDni;

    @Column(name = "remitente_nombre", nullable = false, length = 120)
    private String remitenteNombre;

    @Column(name = "remitente_rol", nullable = false, length = 20)
    private String remitenteRol;

    @Column(name = "contenido", nullable = false, length = 800)
    private String contenido;

    @Column(name = "codigo_vale_ref", length = 15)
    private String codigoValeRef;

    @Column(name = "fecha_envio", nullable = false)
    private LocalDateTime fechaEnvio = LocalDateTime.now();

    public Long getIdMensaje() {
        return idMensaje;
    }

    public void setIdMensaje(Long idMensaje) {
        this.idMensaje = idMensaje;
    }

    public String getCanal() {
        return canal;
    }

    public void setCanal(String canal) {
        this.canal = canal;
    }

    public String getRemitenteDni() {
        return remitenteDni;
    }

    public void setRemitenteDni(String remitenteDni) {
        this.remitenteDni = remitenteDni;
    }

    public String getRemitenteNombre() {
        return remitenteNombre;
    }

    public void setRemitenteNombre(String remitenteNombre) {
        this.remitenteNombre = remitenteNombre;
    }

    public String getRemitenteRol() {
        return remitenteRol;
    }

    public void setRemitenteRol(String remitenteRol) {
        this.remitenteRol = remitenteRol;
    }

    public String getContenido() {
        return contenido;
    }

    public void setContenido(String contenido) {
        this.contenido = contenido;
    }

    public String getCodigoValeRef() {
        return codigoValeRef;
    }

    public void setCodigoValeRef(String codigoValeRef) {
        this.codigoValeRef = codigoValeRef;
    }

    public LocalDateTime getFechaEnvio() {
        return fechaEnvio;
    }

    public void setFechaEnvio(LocalDateTime fechaEnvio) {
        this.fechaEnvio = fechaEnvio;
    }
}
