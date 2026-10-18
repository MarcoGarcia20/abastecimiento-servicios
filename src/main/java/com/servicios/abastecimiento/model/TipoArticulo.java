package com.servicios.abastecimiento.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

@Document(collection = "tipo_articulo")
public class TipoArticulo {

    @Id
    @Field("_id")
    private Integer idTipoArticulo;

    @Field("descripcion")
    private String descripcion;

    public TipoArticulo() {
    }

    public TipoArticulo(String descripcion) {
        this.descripcion = descripcion;
    }

    public TipoArticulo(Integer idTipoArticulo, String descripcion) {
        this.idTipoArticulo = idTipoArticulo;
        this.descripcion = descripcion;
    }

    public Integer getIdTipoArticulo() {
        return idTipoArticulo;
    }

    public void setIdTipoArticulo(Integer idTipoArticulo) {
        this.idTipoArticulo = idTipoArticulo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }
}
