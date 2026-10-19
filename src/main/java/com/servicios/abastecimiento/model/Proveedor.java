package com.servicios.abastecimiento.model;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Schema(description = "Entidad que representa una empresa proveedora de insumos lácteos")
@Entity
@Table(name = "proveedor")
public class Proveedor {

    @Schema(description = "Identificador único autogenerado del proveedor", example = "1")
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_proveedor")
    private Integer idProveedor;

    @Schema(description = "Número de RUC del proveedor (exactamente 11 dígitos numéricos)", example = "20100010724")
    @NotBlank(message = "El RUC del proveedor es obligatorio y no puede estar vacío")
    @Pattern(regexp = "^\\d{11}$", message = "El RUC debe tener exactamente 11 dígitos numéricos")
    @Column(name = "ruc", nullable = false, unique = true, length = 11)
    private String ruc;

    @Schema(description = "Razón social o nombre comercial de la empresa proveedora", example = "Gloria S.A.")
    @NotBlank(message = "La razón social o nombre del proveedor es obligatorio")
    @Size(max = 150, message = "El nombre del proveedor no puede superar los 150 caracteres")
    @Column(name = "nombre", nullable = false, length = 150)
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
