package com.servicios.abastecimiento.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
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

    @Column(name = "tipo_mensaje", nullable = false, length = 20)
    private String tipoMensaje = "TEXT";

    @Column(name = "archivo_nombre", length = 180)
    private String archivoNombre;

    @Column(name = "archivo_mime", length = 80)
    private String archivoMime;

    @Column(name = "archivo_data", columnDefinition = "TEXT")
    private String archivoData;

    @Column(name = "audio_duracion")
    private Integer audioDuracion;

    @Column(name = "latitud", precision = 10, scale = 7)
    private BigDecimal latitud;

    @Column(name = "longitud", precision = 10, scale = 7)
    private BigDecimal longitud;

    @Column(name = "ubicacion_etiqueta", length = 180)
    private String ubicacionEtiqueta;

    @Column(name = "reply_to_id")
    private Long replyToId;

    @Column(name = "reply_to_nombre", length = 120)
    private String replyToNombre;

    @Column(name = "reply_to_preview", length = 240)
    private String replyToPreview;

    @Column(name = "eliminado_todos", nullable = false)
    private Boolean eliminadoTodos = false;

    @Column(name = "oculto_para_dnis", nullable = false, length = 400)
    private String ocultoParaDnis = "";

    @Column(name = "reacciones", nullable = false, length = 500)
    private String reacciones = "";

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

    public String getTipoMensaje() {
        return tipoMensaje;
    }

    public void setTipoMensaje(String tipoMensaje) {
        this.tipoMensaje = tipoMensaje;
    }

    public String getArchivoNombre() {
        return archivoNombre;
    }

    public void setArchivoNombre(String archivoNombre) {
        this.archivoNombre = archivoNombre;
    }

    public String getArchivoMime() {
        return archivoMime;
    }

    public void setArchivoMime(String archivoMime) {
        this.archivoMime = archivoMime;
    }

    public String getArchivoData() {
        return archivoData;
    }

    public void setArchivoData(String archivoData) {
        this.archivoData = archivoData;
    }

    public Integer getAudioDuracion() {
        return audioDuracion;
    }

    public void setAudioDuracion(Integer audioDuracion) {
        this.audioDuracion = audioDuracion;
    }

    public BigDecimal getLatitud() {
        return latitud;
    }

    public void setLatitud(BigDecimal latitud) {
        this.latitud = latitud;
    }

    public BigDecimal getLongitud() {
        return longitud;
    }

    public void setLongitud(BigDecimal longitud) {
        this.longitud = longitud;
    }

    public String getUbicacionEtiqueta() {
        return ubicacionEtiqueta;
    }

    public void setUbicacionEtiqueta(String ubicacionEtiqueta) {
        this.ubicacionEtiqueta = ubicacionEtiqueta;
    }

    public Long getReplyToId() {
        return replyToId;
    }

    public void setReplyToId(Long replyToId) {
        this.replyToId = replyToId;
    }

    public String getReplyToNombre() {
        return replyToNombre;
    }

    public void setReplyToNombre(String replyToNombre) {
        this.replyToNombre = replyToNombre;
    }

    public String getReplyToPreview() {
        return replyToPreview;
    }

    public void setReplyToPreview(String replyToPreview) {
        this.replyToPreview = replyToPreview;
    }

    public Boolean getEliminadoTodos() {
        return eliminadoTodos;
    }

    public void setEliminadoTodos(Boolean eliminadoTodos) {
        this.eliminadoTodos = eliminadoTodos;
    }

    public String getOcultoParaDnis() {
        return ocultoParaDnis;
    }

    public void setOcultoParaDnis(String ocultoParaDnis) {
        this.ocultoParaDnis = ocultoParaDnis;
    }

    public String getReacciones() {
        return reacciones;
    }

    public void setReacciones(String reacciones) {
        this.reacciones = reacciones;
    }
}
