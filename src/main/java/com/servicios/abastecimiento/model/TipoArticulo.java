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

@Schema(description = "Entidad que representa una categoría o tipo de artículo lácteo")
@Entity
@Table(name = "tipo_articulo")
public class TipoArticulo {

    @Schema(description = "Identificador único autogenerado del tipo de artículo", example = "1")
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_tipo_articulo")
    private Integer idTipoArticulo;

    @Schema(description = "Descripción o nombre de la categoría", example = "Quesos Madurados y Frescos")
    @NotBlank(message = "La descripción del tipo de artículo es obligatoria y no puede estar vacía")
    @Size(max = 100, message = "La descripción no puede superar los 100 caracteres")
    @Column(name = "descripcion", nullable = false, length = 100)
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
