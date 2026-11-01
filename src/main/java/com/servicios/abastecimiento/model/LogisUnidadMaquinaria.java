package com.servicios.abastecimiento.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "logis_unidad_maquinaria")
public class LogisUnidadMaquinaria {

    @Id
    @Column(name = "codigo", nullable = false)
    private Integer codigo;

    @Column(name = "descripcion", length = 150, nullable = false)
    private String descripcion;

    @Column(name = "tipo_vehiculo", length = 50, nullable = false)
    private String tipoVehiculo;

    @Column(name = "placa", length = 10, nullable = false, unique = true)
    private String placa;

    public LogisUnidadMaquinaria() {
    }

    public Integer getCodigo() {
        return codigo;
    }

    public void setCodigo(Integer codigo) {
        this.codigo = codigo;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public String getTipoVehiculo() {
        return tipoVehiculo;
    }

    public void setTipoVehiculo(String tipoVehiculo) {
        this.tipoVehiculo = tipoVehiculo;
    }

    public String getPlaca() {
        return placa;
    }

    public void setPlaca(String placa) {
        this.placa = placa;
    }
}
