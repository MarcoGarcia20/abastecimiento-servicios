package com.servicios.abastecimiento.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

@Document(collection = "unidad_medida")
public class UnidadMedida {

    @Id
    @Field("_id")
    private Integer idUnidadMedida;

    @Field("descripcion")
    private String descripcion;

    public UnidadMedida() {
    }

    public UnidadMedida(String descripcion) {
        this.descripcion = descripcion;
    }

    public UnidadMedida(Integer idUnidadMedida, String descripcion) {
        this.idUnidadMedida = idUnidadMedida;
        this.descripcion = descripcion;
    }

    public Integer getIdUnidadMedida() {
        return idUnidadMedida;
    }

    public void setIdUnidadMedida(Integer idUnidadMedida) {
        this.idUnidadMedida = idUnidadMedida;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }
}
