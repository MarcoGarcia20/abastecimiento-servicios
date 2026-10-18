package com.servicios.abastecimiento.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Transient;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.math.BigDecimal;

@Document(collection = "articulo")
public class Articulo {

    @Id
    @Field("_id")
    private Integer idArticulo;

    @Field("descripcion")
    private String descripcion;

    @Field("precio")
    private BigDecimal precio;

    @Field("id_tipo_articulo")
    private Integer idTipoArticulo;

    @Field("id_unidad_medida")
    private Integer idUnidadMedida;

    @Field("id_proveedor")
    private Integer idProveedor;

    @Transient
    private TipoArticulo tipoArticulo;

    @Transient
    private UnidadMedida unidadMedida;

    @Transient
    private Proveedor proveedor;

    public Articulo() {
    }

    public Articulo(Integer idArticulo, String descripcion, BigDecimal precio, Integer idTipoArticulo, Integer idUnidadMedida, Integer idProveedor) {
        this.idArticulo = idArticulo;
        this.descripcion = descripcion;
        this.precio = precio;
        this.idTipoArticulo = idTipoArticulo;
        this.idUnidadMedida = idUnidadMedida;
        this.idProveedor = idProveedor;
    }

    public Articulo(String descripcion, BigDecimal precio, TipoArticulo tipoArticulo, UnidadMedida unidadMedida, Proveedor proveedor) {
        this.descripcion = descripcion;
        this.precio = precio;
        this.tipoArticulo = tipoArticulo;
        this.unidadMedida = unidadMedida;
        this.proveedor = proveedor;
        if (tipoArticulo != null) this.idTipoArticulo = tipoArticulo.getIdTipoArticulo();
        if (unidadMedida != null) this.idUnidadMedida = unidadMedida.getIdUnidadMedida();
        if (proveedor != null) this.idProveedor = proveedor.getIdProveedor();
    }

    public Articulo(Integer idArticulo, String descripcion, BigDecimal precio, TipoArticulo tipoArticulo, UnidadMedida unidadMedida, Proveedor proveedor) {
        this.idArticulo = idArticulo;
        this.descripcion = descripcion;
        this.precio = precio;
        this.tipoArticulo = tipoArticulo;
        this.unidadMedida = unidadMedida;
        this.proveedor = proveedor;
        if (tipoArticulo != null) this.idTipoArticulo = tipoArticulo.getIdTipoArticulo();
        if (unidadMedida != null) this.idUnidadMedida = unidadMedida.getIdUnidadMedida();
        if (proveedor != null) this.idProveedor = proveedor.getIdProveedor();
    }

    public Integer getIdArticulo() {
        return idArticulo;
    }

    public void setIdArticulo(Integer idArticulo) {
        this.idArticulo = idArticulo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public BigDecimal getPrecio() {
        return precio;
    }

    public void setPrecio(BigDecimal precio) {
        this.precio = precio;
    }

    public Integer getIdTipoArticulo() {
        return idTipoArticulo;
    }

    public void setIdTipoArticulo(Integer idTipoArticulo) {
        this.idTipoArticulo = idTipoArticulo;
    }

    public Integer getIdUnidadMedida() {
        return idUnidadMedida;
    }

    public void setIdUnidadMedida(Integer idUnidadMedida) {
        this.idUnidadMedida = idUnidadMedida;
    }

    public Integer getIdProveedor() {
        return idProveedor;
    }

    public void setIdProveedor(Integer idProveedor) {
        this.idProveedor = idProveedor;
    }

    public TipoArticulo getTipoArticulo() {
        return tipoArticulo;
    }

    public void setTipoArticulo(TipoArticulo tipoArticulo) {
        this.tipoArticulo = tipoArticulo;
    }

    public UnidadMedida getUnidadMedida() {
        return unidadMedida;
    }

    public void setUnidadMedida(UnidadMedida unidadMedida) {
        this.unidadMedida = unidadMedida;
    }

    public Proveedor getProveedor() {
        return proveedor;
    }

    public void setProveedor(Proveedor proveedor) {
        this.proveedor = proveedor;
    }
}
