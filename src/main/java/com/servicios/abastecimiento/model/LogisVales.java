package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "logis_vales")
public class LogisVales {

    @Id
    @Column(name = "codigo_vale", length = 10, nullable = false)
    private String codigoVale;

    @Column(name = "cod_zonal", length = 2, nullable = false)
    private String codZonal;

    @Column(name = "cod_localidad", length = 2, nullable = false)
    private String codLocalidad;

    @Column(name = "cod_proveedor", length = 11, nullable = false)
    private String codProveedor;

    @Column(name = "nrocontrato", length = 10)
    private String nroContrato;

    @Column(name = "cod_trabajador", length = 8, nullable = false)
    private String codTrabajador;

    @Column(name = "fecha_emision", nullable = false)
    private LocalDateTime fechaEmision;

    @Column(name = "id_suministro", length = 15, nullable = false)
    private String idSuministro;

    @Column(name = "cantidad_emitida", precision = 14, scale = 2, nullable = false)
    private BigDecimal cantidadEmitida;

    @Column(name = "precio", precision = 14, scale = 2, nullable = false)
    private BigDecimal precio;

    @Column(name = "cod_centrocosto", length = 15, nullable = false)
    private String codCentrocosto;

    @Column(name = "codigo_unidad", nullable = false)
    private Integer codigoUnidad;

    @Column(name = "estado_vale", nullable = false)
    private Integer estadoVale = 0;

    @Column(name = "observacion", columnDefinition = "TEXT")
    private String observacion;

    @Column(name = "fecha_consumo")
    private LocalDateTime fechaConsumo;

    @Column(name = "cantidad_consumida", precision = 14, scale = 2)
    private BigDecimal cantidadConsumida;

    @Column(name = "precio_real", precision = 14, scale = 2)
    private BigDecimal precioReal;

    @Column(name = "importe", precision = 14, scale = 2)
    private BigDecimal importe;

    @Column(name = "ticket", length = 15)
    private String ticket;

    @Column(name = "estado_comprobante")
    private Boolean estadoComprobante = false;

    @Column(name = "usuario", length = 8)
    private String usuario;

    @Column(name = "usuario_autoriza", length = 8)
    private String usuarioAutoriza;

    @Column(name = "fecha_autorizacion")
    private LocalDateTime fechaAutorizacion;

    @Column(name = "fecha_operacion_autorizacion")
    private LocalDateTime fechaOperacionAutorizacion;

    @Column(name = "codigo_factura")
    private Integer codigoFactura;

    @Column(name = "fecha_anulacion")
    private LocalDateTime fechaAnulacion;

    @Column(name = "observacion_anulacion", columnDefinition = "TEXT")
    private String observacionAnulacion;

    @Column(name = "estado")
    private Boolean estado = true;

    @Column(name = "kilometraje", precision = 10, scale = 1)
    private BigDecimal kilometraje;

    @Column(name = "firma_chofer", columnDefinition = "TEXT")
    private String firmaChofer;

    @Column(name = "firma_autorizador", columnDefinition = "TEXT")
    private String firmaAutorizador;

    @Column(name = "evidencia_foto", columnDefinition = "TEXT")
    private String evidenciaFoto;

    public LogisVales() {
    }

    public String getCodigoVale() {
        return codigoVale != null ? codigoVale.trim() : null;
    }

    public void setCodigoVale(String codigoVale) {
        this.codigoVale = codigoVale;
    }

    public String getCodZonal() {
        return codZonal != null ? codZonal.trim() : null;
    }

    public void setCodZonal(String codZonal) {
        this.codZonal = codZonal;
    }

    public String getCodLocalidad() {
        return codLocalidad != null ? codLocalidad.trim() : null;
    }

    public void setCodLocalidad(String codLocalidad) {
        this.codLocalidad = codLocalidad;
    }

    public String getCodProveedor() {
        return codProveedor != null ? codProveedor.trim() : null;
    }

    public void setCodProveedor(String codProveedor) {
        this.codProveedor = codProveedor;
    }

    public String getNroContrato() {
        return nroContrato != null ? nroContrato.trim() : null;
    }

    public void setNroContrato(String nroContrato) {
        this.nroContrato = nroContrato;
    }

    public String getCodTrabajador() {
        return codTrabajador != null ? codTrabajador.trim() : null;
    }

    public void setCodTrabajador(String codTrabajador) {
        this.codTrabajador = codTrabajador;
    }

    public LocalDateTime getFechaEmision() {
        return fechaEmision;
    }

    public void setFechaEmision(LocalDateTime fechaEmision) {
        this.fechaEmision = fechaEmision;
    }

    public String getIdSuministro() {
        return idSuministro != null ? idSuministro.trim() : null;
    }

    public void setIdSuministro(String idSuministro) {
        this.idSuministro = idSuministro;
    }

    public BigDecimal getCantidadEmitida() {
        return cantidadEmitida;
    }

    public void setCantidadEmitida(BigDecimal cantidadEmitida) {
        this.cantidadEmitida = cantidadEmitida;
    }

    public BigDecimal getPrecio() {
        return precio;
    }

    public void setPrecio(BigDecimal precio) {
        this.precio = precio;
    }

    public String getCodCentrocosto() {
        return codCentrocosto != null ? codCentrocosto.trim() : null;
    }

    public void setCodCentrocosto(String codCentrocosto) {
        this.codCentrocosto = codCentrocosto;
    }

    public Integer getCodigoUnidad() {
        return codigoUnidad;
    }

    public void setCodigoUnidad(Integer codigoUnidad) {
        this.codigoUnidad = codigoUnidad;
    }

    public Integer getEstadoVale() {
        return estadoVale;
    }

    public void setEstadoVale(Integer estadoVale) {
        this.estadoVale = estadoVale;
    }

    public String getObservacion() {
        return observacion;
    }

    public void setObservacion(String observacion) {
        this.observacion = observacion;
    }

    public LocalDateTime getFechaConsumo() {
        return fechaConsumo;
    }

    public void setFechaConsumo(LocalDateTime fechaConsumo) {
        this.fechaConsumo = fechaConsumo;
    }

    public BigDecimal getCantidadConsumida() {
        return cantidadConsumida;
    }

    public void setCantidadConsumida(BigDecimal cantidadConsumida) {
        this.cantidadConsumida = cantidadConsumida;
    }

    public BigDecimal getPrecioReal() {
        return precioReal;
    }

    public void setPrecioReal(BigDecimal precioReal) {
        this.precioReal = precioReal;
    }

    public BigDecimal getImporte() {
        return importe;
    }

    public void setImporte(BigDecimal importe) {
        this.importe = importe;
    }

    public String getTicket() {
        return ticket != null ? ticket.trim() : null;
    }

    public void setTicket(String ticket) {
        this.ticket = ticket;
    }

    public Boolean getEstadoComprobante() {
        return estadoComprobante;
    }

    public void setEstadoComprobante(Boolean estadoComprobante) {
        this.estadoComprobante = estadoComprobante;
    }

    public String getUsuario() {
        return usuario != null ? usuario.trim() : null;
    }

    public void setUsuario(String usuario) {
        this.usuario = usuario;
    }

    public String getUsuarioAutoriza() {
        return usuarioAutoriza != null ? usuarioAutoriza.trim() : null;
    }

    public void setUsuarioAutoriza(String usuarioAutoriza) {
        this.usuarioAutoriza = usuarioAutoriza;
    }

    public LocalDateTime getFechaAutorizacion() {
        return fechaAutorizacion;
    }

    public void setFechaAutorizacion(LocalDateTime fechaAutorizacion) {
        this.fechaAutorizacion = fechaAutorizacion;
    }

    public LocalDateTime getFechaOperacionAutorizacion() {
        return fechaOperacionAutorizacion;
    }

    public void setFechaOperacionAutorizacion(
            LocalDateTime fechaOperacionAutorizacion) {
        this.fechaOperacionAutorizacion = fechaOperacionAutorizacion;
    }

    public Integer getCodigoFactura() {
        return codigoFactura;
    }

    public void setCodigoFactura(Integer codigoFactura) {
        this.codigoFactura = codigoFactura;
    }

    public LocalDateTime getFechaAnulacion() {
        return fechaAnulacion;
    }

    public void setFechaAnulacion(LocalDateTime fechaAnulacion) {
        this.fechaAnulacion = fechaAnulacion;
    }

    public String getObservacionAnulacion() {
        return observacionAnulacion;
    }

    public void setObservacionAnulacion(String observacionAnulacion) {
        this.observacionAnulacion = observacionAnulacion;
    }

    public Boolean getEstado() {
        return estado;
    }

    public void setEstado(Boolean estado) {
        this.estado = estado;
    }

    public BigDecimal getKilometraje() {
        return kilometraje;
    }

    public void setKilometraje(BigDecimal kilometraje) {
        this.kilometraje = kilometraje;
    }

    public String getFirmaChofer() {
        return firmaChofer;
    }

    public void setFirmaChofer(String firmaChofer) {
        this.firmaChofer = firmaChofer;
    }

    public String getFirmaAutorizador() {
        return firmaAutorizador;
    }

    public void setFirmaAutorizador(String firmaAutorizador) {
        this.firmaAutorizador = firmaAutorizador;
    }

    public String getEvidenciaFoto() {
        return evidenciaFoto;
    }

    public void setEvidenciaFoto(String evidenciaFoto) {
        this.evidenciaFoto = evidenciaFoto;
    }
}
