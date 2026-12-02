package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.model.Proveedor;
import com.servicios.abastecimiento.model.Suministro;
import com.servicios.abastecimiento.repository.LogisValesRepository;
import com.servicios.abastecimiento.service.ValesPdfService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.persistence.EntityManager;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/public")
@Tag(
        name = "Verificación Pública QR",
        description = "Endpoint público para validar la autenticidad de un vale mediante código QR"
)
public class PublicVerificationController {

    private final LogisValesRepository valesRepository;
    private final EntityManager entityManager;

    public PublicVerificationController(
            LogisValesRepository valesRepository,
            EntityManager entityManager) {
        this.valesRepository = valesRepository;
        this.entityManager = entityManager;
    }

    @Operation(
            summary = "Verificar autenticidad pública de un vale",
            description = "Devuelve los datos oficiales y la huella SHA-256 del vale sin requerir inicio de sesión."
    )
    @GetMapping("/verificar/{codigoVale}")
    public ResponseEntity<Map<String, Object>> verificarVale(@PathVariable String codigoVale) {
        String codigo = codigoVale == null ? "" : codigoVale.trim();
        Optional<LogisVales> opt = codigo.isEmpty() ? Optional.empty() : valesRepository.findById(codigo);

        Map<String, Object> body = new LinkedHashMap<>();
        if (opt.isEmpty()) {
            body.put("autentico", false);
            body.put("codigoVale", codigo);
            body.put("mensaje", "El código escaneado no corresponde a ningún vale emitido por Logística360.");
            return ResponseEntity.ok(body);
        }

        LogisVales v = opt.get();
        Proveedor prov = entityManager.find(Proveedor.class, v.getCodProveedor());
        Suministro sum = entityManager.find(Suministro.class, v.getIdSuministro());

        body.put("autentico", Boolean.TRUE.equals(v.getEstado()));
        body.put("codigoVale", v.getCodigoVale());
        body.put("estadoVale", v.getEstadoVale());
        body.put("descripcionEstado", describirEstado(v.getEstadoVale()));
        body.put("codProveedor", v.getCodProveedor());
        body.put("proveedorNombre", prov != null ? prov.getRazonSocial() : v.getCodProveedor());
        body.put("proveedorDireccion", prov != null ? prov.getDireccion() : null);
        body.put("nroContrato", v.getNroContrato() != null ? v.getNroContrato() : "S/C");
        body.put("idSuministro", v.getIdSuministro());
        body.put("suministroNombre", sum != null ? sum.getDescripcion() : v.getIdSuministro());
        body.put("cantidadEmitida", v.getCantidadEmitida());
        body.put("cantidadConsumida", v.getCantidadConsumida());
        body.put("precio", v.getPrecio());
        body.put("precioReal", v.getPrecioReal());
        body.put("importe", v.getImporte());
        body.put("ticket", v.getTicket());
        body.put("codigoFactura", v.getCodigoFactura());
        body.put("codigoUnidad", v.getCodigoUnidad());
        body.put("kilometraje", v.getKilometraje());
        body.put("fechaEmision", v.getFechaEmision());
        body.put("fechaAutorizacion", v.getFechaAutorizacion());
        body.put("fechaConsumo", v.getFechaConsumo());
        body.put("fechaAnulacion", v.getFechaAnulacion());
        body.put("observacionAnulacion", v.getObservacionAnulacion());
        body.put("tieneFirmaDigital", v.getFirmaAutorizador() != null && !v.getFirmaAutorizador().isBlank());
        body.put("huellaDigital", ValesPdfService.calcularHuellaDigital(v));
        body.put("mensaje", "Documento auténtico verificado en tiempo real en Logística360.");

        return ResponseEntity.ok(body);
    }

    private String describirEstado(Integer estado) {
        if (estado == null) return "DESCONOCIDO";
        return switch (estado) {
            case 0 -> "EMITIDO";
            case 1 -> "AUTORIZADO";
            case 3 -> "USADO";
            case 4 -> "ANULADO";
            default -> "NO DEFINIDO";
        };
    }
}
