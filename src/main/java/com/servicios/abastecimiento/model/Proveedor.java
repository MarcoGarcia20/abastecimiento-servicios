package com.servicios.abastecimiento.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

@Document(collection = "proveedor")
public class Proveedor {

    @Id
    @Field("_id")
    private Integer idProveedor;

    @Field("ruc")
    private String ruc;

    @Field("nombre")
    private String nombre;

    public Proveedor() {
    }

    public Proveedor(String ruc, String nombre) {
        this.ruc = ruc;
        this.nombre = nombre;
    }

    public Proveedor(Integer idProveedor, String ruc, String nombre) {
        this.idProveedor = idProveedor;
        this.ruc = ruc;
        this.nombre = nombre;
    }

    public Integer getIdProveedor() {
        return idProveedor;
    }

    public void setIdProveedor(Integer idProveedor) {
        this.idProveedor = idProveedor;
    }

    public String getRuc() {
        return ruc;
    }

    public void setRuc(String ruc) {
        this.ruc = ruc;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }
}
