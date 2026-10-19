package com.servicios.abastecimiento.model;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Entidad que representa una unidad de medida para el control de inventario")
@Entity
@Table(name = "unidad_medida")
public class UnidadMedida {

    @Schema(description = "Identificador único autogenerado de la unidad de medida", example = "1")
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_unidad_medida")
    private Integer idUnidadMedida;

    @Schema(description = "Descripción de la unidad de medida", example = "Kilogramo (kg)")
    @NotBlank(message = "La descripción de la unidad de medida es obligatoria y no puede estar vacía")
    @Size(max = 50, message = "La descripción no puede superar los 50 caracteres")
    @Column(name = "descripcion", nullable = false, length = 50)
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
