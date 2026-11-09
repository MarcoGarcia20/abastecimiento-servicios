
package com.servicios.abastecimiento.controller;

import com.servicios.abastecimiento.service.ValesPdfService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/vales")
@Tag(
        name = "PDF de Vales",
        description = "Servicio REST para generar "
                + "y descargar vales de combustible en PDF"
)
public class ValesPdfController {

    private final ValesPdfService pdfService;

    public ValesPdfController(
            ValesPdfService pdfService) {

        this.pdfService = pdfService;
    }

    /**
     * Genera y descarga el PDF de un vale.
     */
    @Operation(
            summary = "Generar PDF de un vale",
            description = "Genera un documento PDF A4 "
                    + "con la información del vale, "
                    + "consumo, facturación y anulación "
                    + "cuando corresponda."
    )
    @ApiResponses({
            @ApiResponse(
                    responseCode = "200",
                    description = "PDF generado correctamente"
            ),
            @ApiResponse(
                    responseCode = "400",
                    description = "Código de vale inválido"
            ),
            @ApiResponse(
                    responseCode = "404",
                    description = "El vale solicitado no existe"
            )
    })
    @GetMapping(
            value = "/{codigoVale}/pdf",
            produces = MediaType.APPLICATION_PDF_VALUE
    )
    public ResponseEntity<byte[]> generarPdf(

            @Parameter(
                    description = "Código del vale",
                    example = "2026110002"
            )
            @PathVariable String codigoVale)
            throws IOException {

        // 1. Generar documento
        byte[] pdf = pdfService.generarPdf(codigoVale);

        // 2. Preparar nombre de descarga
        String codigoSeguro = codigoVale.trim();

        String nombreArchivo =
                "Vale_Combustible_"
                + codigoSeguro
                + ".pdf";

        // 3. Configurar encabezados HTTP
        ContentDisposition disposition =
                ContentDisposition.attachment()
                        .filename(
                                nombreArchivo,
                                StandardCharsets.UTF_8
                        )
                        .build();

        HttpHeaders headers = new HttpHeaders();

        headers.setContentDisposition(disposition);
        headers.setContentType(
                MediaType.APPLICATION_PDF
        );
        headers.setContentLength(pdf.length);
        headers.setCacheControl("no-store");

        // 4. Devolver archivo
        return ResponseEntity
                .ok()
                .headers(headers)
                .body(pdf);
    }
}
