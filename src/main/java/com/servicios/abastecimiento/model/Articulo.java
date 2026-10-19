package com.servicios.abastecimiento.model;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Schema(description = "Entidad que representa un artículo de abastecimiento lácteo")
@Entity
@Table(name = "articulo")
public class Articulo {

    @Schema(description = "Identificador único autogenerado del artículo", example = "1")
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_articulo")
    private Integer idArticulo;

    @Schema(description = "Descripción detallada del artículo lácteo", example = "Leche Entera UHT 1L")
    @NotBlank(message = "La descripción es obligatoria y no puede estar vacía")
    @Size(max = 150, message = "La descripción no puede superar los 150 caracteres")
    @Column(name = "descripcion", nullable = false, length = 150)
    private String descripcion;

    @Schema(description = "Precio unitario del artículo en moneda local (S/)", example = "5.20")
    @NotNull(message = "El precio es obligatorio")
    @Positive(message = "El precio debe ser un valor positivo mayor a cero")
    @Column(name = "precio", nullable = false, precision = 10, scale = 2)
    private BigDecimal precio;

    @Schema(description = "Categoría o tipo de producto lácteo asociado")
    @NotNull(message = "El tipo de artículo es obligatorio")
    @ManyToOne(optional = false)
    @JoinColumn(name = "id_tipo_articulo", nullable = false)
    private TipoArticulo tipoArticulo;

    @Schema(description = "Unidad de medida asociada al artículo")
    @NotNull(message = "La unidad de medida es obligatoria")
    @ManyToOne(optional = false)
    @JoinColumn(name = "id_unidad_medida", nullable = false)
    private UnidadMedida unidadMedida;

    @Schema(description = "Proveedor que suministra el artículo")
    @NotNull(message = "El proveedor es obligatorio")
    @ManyToOne(optional = false)
    @JoinColumn(name = "id_proveedor", nullable = false)
    private Proveedor proveedor;

    public Articulo() {
    }

    public Articulo(String descripcion, BigDecimal precio, TipoArticulo tipoArticulo, UnidadMedida unidadMedida, Proveedor proveedor) {
        this.descripcion = descripcion;
        this.precio = precio;
        this.tipoArticulo = tipoArticulo;
        this.unidadMedida = unidadMedida;
        this.proveedor = proveedor;
    }

    public Articulo(Integer idArticulo, String descripcion, BigDecimal precio, TipoArticulo tipoArticulo, UnidadMedida unidadMedida, Proveedor proveedor) {
        this.idArticulo = idArticulo;
        this.descripcion = descripcion;
        this.precio = precio;
        this.tipoArticulo = tipoArticulo;
        this.unidadMedida = unidadMedida;
        this.proveedor = proveedor;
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