package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.service.ValesPdfService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/vales")
@Tag(
        name = "PDF de Vales",
        description = "Servicio REST para generar comprobantes oficiales con QR/firma y reportes ejecutivos PDF"
)
public class ValesPdfController {

    private final ValesPdfService pdfService;

    public ValesPdfController(ValesPdfService pdfService) {
        this.pdfService = pdfService;
    }

    @Operation(
            summary = "Generar PDF oficial de un vale (incluye código QR verificable y firma digital)",
            description = "Genera un documento PDF A4 con datos del vale, QR de verificación pública, firma manuscrita y huella SHA-256."
    )
    @GetMapping(value = "/{codigoVale}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> generarPdf(
            @Parameter(description = "Código del vale", example = "2026110002")
            @PathVariable String codigoVale,
            HttpServletRequest request) throws IOException {

        String baseUrl = resolverBaseUrl(request);
        byte[] pdf = pdfService.generarPdf(codigoVale, baseUrl);

        String nombreArchivo = "Vale_Combustible_" + codigoVale.trim() + ".pdf";
        return respuestaPdf(pdf, nombreArchivo);
    }

    @Operation(
            summary = "Descargar Reporte Gerencial de Gastos en PDF A4",
            description = "Genera un resumen ejecutivo con KPIs, desglose por combustible y evolución mensual del año consultado."
    )
    @GetMapping(value = "/consultas/reporte-ejecutivo-pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> generarReporteEjecutivo(
            @RequestParam int anio,
            @RequestParam(required = false) Integer mes) throws IOException {

        byte[] pdf = pdfService.generarReporteEjecutivoPdf(anio, mes);
        String sufijo = mes != null ? String.format("%d_%02d", anio, mes) : String.valueOf(anio);
        return respuestaPdf(pdf, "Reporte_Ejecutivo_Logistica360_" + sufijo + ".pdf");
    }

    private ResponseEntity<byte[]> respuestaPdf(byte[] pdf, String nombreArchivo) {
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(nombreArchivo, StandardCharsets.UTF_8)
                .build();

        HttpHeaders headers = new HttpHeaders();
        headers.setContentDisposition(disposition);
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentLength(pdf.length);
        headers.setCacheControl("no-store");

        return ResponseEntity.ok().headers(headers).body(pdf);
    }

    private String resolverBaseUrl(HttpServletRequest request) {
        String forwardedProto = request.getHeader("X-Forwarded-Proto");
        String forwardedHost = request.getHeader("X-Forwarded-Host");
        if (forwardedHost != null && !forwardedHost.isBlank()) {
            String proto = (forwardedProto != null && !forwardedProto.isBlank()) ? forwardedProto : "https";
            return proto + "://" + forwardedHost;
        }
        String scheme = request.getScheme();
        String host = request.getServerName();
        int port = request.getServerPort();
        boolean defaultPort = ("http".equals(scheme) && port == 80) || ("https".equals(scheme) && port == 443);
        return defaultPort ? scheme + "://" + host : scheme + "://" + host + ":" + port;
    }
}
