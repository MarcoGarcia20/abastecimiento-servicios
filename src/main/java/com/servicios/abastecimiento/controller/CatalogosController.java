
package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.dto.CatalogoResponse;
import com.servicios.abastecimiento.service.CatalogosService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/catalogos")
@Tag(
        name = "Catálogos",
        description = "Consultas de datos maestros "
                + "para formularios del sistema de vales"
)
public class CatalogosController {

    private final CatalogosService catalogosService;

    public CatalogosController(
            CatalogosService catalogosService) {

        this.catalogosService = catalogosService;
    }

    /**
     * 1. Listar zonales.
     */
    @Operation(
            summary = "Consultar zonales",
            description = "Devuelve las zonales "
                    + "registradas en PostgreSQL."
    )
    @GetMapping("/zonales")
    public ResponseEntity<List<CatalogoResponse>>
            listarZonales() {

        return ResponseEntity.ok(
                catalogosService.listarZonales()
        );
    }

    /**
     * 2. Listar localidades de una zonal.
     */
    @Operation(
            summary = "Consultar localidades por zonal",
            description = "Devuelve las localidades "
                    + "relacionadas con una zonal."
    )
    @GetMapping("/localidades")
    public ResponseEntity<List<CatalogoResponse>>
            listarLocalidades(

            @Parameter(
                    description = "Código de la zonal",
                    example = "01"
            )
            @RequestParam String zonal) {

        return ResponseEntity.ok(
                catalogosService.listarLocalidades(zonal)
        );
    }

    /**
     * 3. Listar proveedores.
     */
    @Operation(
            summary = "Consultar proveedores",
            description = "Devuelve los proveedores "
                    + "con su RUC y razón social."
    )
    @GetMapping("/proveedores")
    public ResponseEntity<List<CatalogoResponse>>
            listarProveedores() {

        return ResponseEntity.ok(
                catalogosService.listarProveedores()
        );
    }

    /**
     * 4. Listar contratos por proveedor.
     */
    @Operation(
            summary = "Consultar contratos de proveedor",
            description = "Devuelve los contratos "
                    + "asociados a un RUC."
    )
    @GetMapping("/contratos")
    public ResponseEntity<List<CatalogoResponse>>
            listarContratos(

            @Parameter(
                    description = "RUC del proveedor",
                    example = "20100032458"
            )
            @RequestParam String proveedor) {

        return ResponseEntity.ok(
                catalogosService.listarContratos(proveedor)
        );
    }

    /**
     * 5. Listar trabajadores.
     */
    @Operation(
            summary = "Consultar trabajadores",
            description = "Devuelve los trabajadores "
                    + "con DNI y nombre completo."
    )
    @GetMapping("/trabajadores")
    public ResponseEntity<List<CatalogoResponse>>
            listarTrabajadores() {

        return ResponseEntity.ok(
                catalogosService.listarTrabajadores()
        );
    }

    /**
     * 6. Listar centros de costo.
     */
    @Operation(
            summary = "Consultar centros de costo",
            description = "Devuelve los centros de costo "
                    + "y sus descripciones."
    )
    @GetMapping("/centros-costo")
    public ResponseEntity<List<CatalogoResponse>>
            listarCentrosCosto() {

        return ResponseEntity.ok(
                catalogosService.listarCentrosCosto()
        );
    }

    /**
     * 7. Listar unidades móviles.
     */
    @Operation(
            summary = "Consultar unidades móviles",
            description = "Devuelve las unidades móviles "
                    + "con placa y descripción."
    )
    @GetMapping("/unidades")
    public ResponseEntity<List<CatalogoResponse>>
            listarUnidadesMoviles() {

        return ResponseEntity.ok(
                catalogosService.listarUnidadesMoviles()
        );
    }
}
