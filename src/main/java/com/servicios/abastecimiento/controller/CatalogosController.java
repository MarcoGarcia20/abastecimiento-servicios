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
import java.util.Map;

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

    @Operation(
            summary = "Consultar trabajadores (opcionalmente filtrados por cargo: CHOFER, JEFE, OPERADOR, CONTADOR)",
            description = "Devuelve los trabajadores activos con DNI, nombre completo y cargo."
    )
    @GetMapping("/trabajadores")
    public ResponseEntity<List<CatalogoResponse>>
            listarTrabajadores(
            @Parameter(
                    description = "Filtro opcional de cargo (ej. CHOFER, JEFE)",
                    example = "CHOFER"
            )
            @RequestParam(required = false) String cargo) {

        return ResponseEntity.ok(
                catalogosService.listarTrabajadores(cargo)
        );
    }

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

    @Operation(
            summary = "Consultar suministros y sus precios (por contrato o lista de precios)",
            description = "Si se indica un contrato, devuelve los combustibles pactados en el contrato con su precio de contrato. Si es S/C o no se indica, devuelve la lista general de suministros con su precio referencial vigente."
    )
    @GetMapping("/suministros")
    public ResponseEntity<List<CatalogoResponse>>
            listarSuministros(
            @Parameter(
                    description = "Código del contrato (o S/C para sin contrato)",
                    example = "CTR-202601"
            )
            @RequestParam(required = false) String contrato) {

        return ResponseEntity.ok(
                catalogosService.listarSuministros(contrato)
        );
    }

    @Operation(
            summary = "Listar grifos geolocalizados para el mapa interactivo GPS",
            description = "Devuelve cada proveedor con latitud, longitud, dirección, contrato vigente, tarifas de combustible y gasto acumulado."
    )
    @GetMapping("/grifos-mapa")
    public ResponseEntity<List<Map<String, Object>>> listarGrifosMapa() {
        return ResponseEntity.ok(catalogosService.listarGrifosMapa());
    }
}
