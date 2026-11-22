package com.servicios.abastecimiento.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;

@Schema(
        description = "Respuesta de catálogo para "
                + "listas desplegables del sistema"
)
@JsonInclude(JsonInclude.Include.NON_NULL)
public class CatalogoResponse {

    @Schema(
            description = "Código identificador del registro",
            example = "01"
    )
    private String codigo;

    @Schema(
            description = "Nombre o descripción del registro",
            example = "PIURA"
    )
    private String nombre;

    @Schema(
            description = "Información adicional (ej. cargo del trabajador o unidad de medida)",
            example = "CHOFER"
    )
    private String extra;

    @Schema(
            description = "Precio pactado en contrato o precio referencial de lista",
            example = "17.80"
    )
    private BigDecimal precio;

    public CatalogoResponse() {
    }

    public CatalogoResponse(String codigo, String nombre) {
        this.codigo = codigo;
        this.nombre = nombre;
    }

    public CatalogoResponse(String codigo, String nombre, String extra, BigDecimal precio) {
        this.codigo = codigo;
        this.nombre = nombre;
        this.extra = extra;
        this.precio = precio;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public String getExtra() {
        return extra;
    }

    public void setExtra(String extra) {
        this.extra = extra;
    }

    public BigDecimal getPrecio() {
        return precio;
    }

    public void setPrecio(BigDecimal precio) {
        this.precio = precio;
    }
}
