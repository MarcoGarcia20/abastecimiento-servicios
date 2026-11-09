
package com.servicios.abastecimiento.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        description = "Respuesta de catálogo para "
                + "listas desplegables del sistema"
)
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

    public CatalogoResponse() {
    }

    public CatalogoResponse(String codigo, String nombre) {
        this.codigo = codigo;
        this.nombre = nombre;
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
}
