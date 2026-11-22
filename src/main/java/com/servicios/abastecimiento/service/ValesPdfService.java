
package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.repository.LogisValesRepository;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
public class ValesPdfService {

    private static final PDType1Font FUENTE =
            new PDType1Font(
                    Standard14Fonts.FontName.HELVETICA
            );

    private static final PDType1Font FUENTE_NEGRITA =
            new PDType1Font(
                    Standard14Fonts.FontName.HELVETICA_BOLD
            );

    private static final Color AZUL =
            new Color(22, 48, 84);

    private static final Color GRIS =
            new Color(95, 105, 115);

    private static final Color NEGRO =
            new Color(35, 40, 45);

    private static final DateTimeFormatter FORMATO_FECHA =
            DateTimeFormatter.ofPattern(
                    "dd/MM/yyyy HH:mm:ss"
            );

    private final LogisValesRepository valesRepository;

    public ValesPdfService(
            LogisValesRepository valesRepository) {

        this.valesRepository = valesRepository;
    }

    /**
     * Genera un PDF A4 para un vale existente.
     * No modifica la base de datos.
     */
    @Transactional(readOnly = true)
    public byte[] generarPdf(String codigoVale)
            throws IOException {

        if (codigoVale == null
                || codigoVale.isBlank()
                || codigoVale.trim().length() > 10) {

            throw new IllegalArgumentException(
                    "Debe indicar un código de vale válido."
            );
        }

        String codigo = codigoVale.trim();

        // 1. Buscar el vale
        LogisVales vale = valesRepository
                .findById(codigo)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "No existe el vale: " + codigo
                        )
                );

        // 2. Crear el documento en memoria
        try (PDDocument documento = new PDDocument();
             ByteArrayOutputStream salida =
                     new ByteArrayOutputStream()) {

            PDPage pagina = new PDPage(
                    PDRectangle.A4
            );

            documento.addPage(pagina);

            try (PDPageContentStream contenido =
                         new PDPageContentStream(
                                 documento, pagina
                         )) {

                float anchoPagina =
                        pagina.getMediaBox().getWidth();

                // 3. Cabecera institucional genérica
                contenido.setNonStrokingColor(AZUL);

                contenido.addRect(
                        0,
                        746,
                        anchoPagina,
                        96
                );

                contenido.fill();

                contenido.setNonStrokingColor(Color.WHITE);

                escribir(
                        contenido,
                        FUENTE_NEGRITA,
                        18,
                        45,
                        804,
                        "CONTROL DE VALES DE COMBUSTIBLE"
                );

                escribir(
                        contenido,
                        FUENTE,
                        11,
                        45,
                        780,
                        "COMPROBANTE DE VALE - LOGISTICA"
                );

                // 4. Información principal
                float y = 724;

                y = seccion(
                        contenido,
                        "DATOS GENERALES",
                        y
                );

                y = fila(
                        contenido,
                        "Codigo de vale:",
                        texto(vale.getCodigoVale()),
                        y
                );

                y = fila(
                        contenido,
                        "Estado:",
                        descripcionEstado(vale.getEstadoVale()),
                        y
                );

                y = fila(
                        contenido,
                        "Fecha de emision:",
                        fecha(vale.getFechaEmision()),
                        y
                );

                y = fila(
                        contenido,
                        "Zonal:",
                        texto(vale.getCodZonal()),
                        y
                );

                y = fila(
                        contenido,
                        "Localidad:",
                        texto(vale.getCodLocalidad()),
                        y
                );

                y = fila(
                        contenido,
                        "Proveedor (RUC):",
                        texto(vale.getCodProveedor()),
                        y
                );

                y = fila(
                        contenido,
                        "Numero de contrato:",
                        vale.getNroContrato() == null
                                ? "S/C"
                                : texto(vale.getNroContrato()),
                        y
                );

                y = fila(
                        contenido,
                        "Chofer solicitante (DNI):",
                        texto(vale.getCodTrabajador()),
                        y
                );

                y = fila(
                        contenido,
                        "Jefe autorizador (DNI):",
                        texto(vale.getUsuarioAutoriza()),
                        y
                );

                y = fila(
                        contenido,
                        "Fecha de autorizacion:",
                        fecha(vale.getFechaAutorizacion()),
                        y
                );

                y = fila(
                        contenido,
                        "Centro de costo:",
                        texto(vale.getCodCentrocosto()),
                        y
                );

                y = fila(
                        contenido,
                        "Codigo de suministro:",
                        texto(vale.getIdSuministro()),
                        y
                );

                y = fila(
                        contenido,
                        "Unidad movil:",
                        vale.getCodigoUnidad() == null
                                ? "No registrada"
                                : vale.getCodigoUnidad().toString(),
                        y
                );

                y = fila(
                        contenido,
                        "Galones emitidos:",
                        numero(vale.getCantidadEmitida()),
                        y
                );

                y = fila(
                        contenido,
                        "Precio de emision:",
                        soles(vale.getPrecio()),
                        y
                );

                // 5. Datos del consumo
                y = seccion(
                        contenido,
                        "DATOS DE ATENCION Y CONSUMO",
                        y - 8
                );

                y = fila(
                        contenido,
                        "Fecha de consumo:",
                        fecha(vale.getFechaConsumo()),
                        y
                );

                y = fila(
                        contenido,
                        "Galones consumidos:",
                        numero(vale.getCantidadConsumida()),
                        y
                );

                y = fila(
                        contenido,
                        "Precio real:",
                        soles(vale.getPrecioReal()),
                        y
                );

                y = fila(
                        contenido,
                        "Importe:",
                        soles(vale.getImporte()),
                        y
                );

                y = fila(
                        contenido,
                        "Ticket:",
                        texto(vale.getTicket()),
                        y
                );

                y = fila(
                        contenido,
                        "Comprobante:",
                        Boolean.TRUE.equals(
                                vale.getEstadoComprobante())
                                ? "SI"
                                : "NO",
                        y
                );

                // 6. Facturación
                y = seccion(
                        contenido,
                        "INFORMACION DE FACTURACION",
                        y - 8
                );

                y = fila(
                        contenido,
                        "Codigo de factura:",
                        vale.getCodigoFactura() == null
                                ? "Sin factura asociada"
                                : vale.getCodigoFactura().toString(),
                        y
                );

                // 7. Anulación, si existe
                if (Integer.valueOf(4).equals(
                        vale.getEstadoVale())) {

                    y = seccion(
                            contenido,
                            "DATOS DE ANULACION",
                            y - 8
                    );

                    y = fila(
                            contenido,
                            "Fecha de anulacion:",
                            fecha(vale.getFechaAnulacion()),
                            y
                    );

                    y = fila(
                            contenido,
                            "Motivo:",
                            texto(vale.getObservacionAnulacion()),
                            y
                    );
                }

                // 8. Pie de página
                contenido.setStrokingColor(
                        new Color(190, 195, 205)
                );

                contenido.moveTo(45, 72);
                contenido.lineTo(anchoPagina - 45, 72);
                contenido.stroke();

                contenido.setNonStrokingColor(GRIS);

                escribir(
                        contenido,
                        FUENTE,
                        9,
                        45,
                        55,
                        "Documento generado desde "
                        + "el Sistema de Vales de Combustible"
                );

                escribir(
                        contenido,
                        FUENTE,
                        8,
                        45,
                        40,
                        "Fecha de generacion: "
                        + fecha(LocalDateTime.now())
                );
            }

            // 9. Generar los bytes del PDF
            documento.save(salida);

            return salida.toByteArray();
        }
    }

    /**
     * Escribe texto en una posición de la página.
     */
    private void escribir(
            PDPageContentStream contenido,
            PDType1Font fuente,
            float tamano,
            float x,
            float y,
            String valor) throws IOException {

        contenido.beginText();
        contenido.setFont(fuente, tamano);
        contenido.newLineAtOffset(x, y);
        contenido.showText(normalizar(valor));
        contenido.endText();
    }

    /**
     * Dibuja un título de sección.
     */
    private float seccion(
            PDPageContentStream contenido,
            String titulo,
            float y) throws IOException {

        contenido.setNonStrokingColor(AZUL);

        escribir(
                contenido,
                FUENTE_NEGRITA,
                11,
                45,
                y,
                titulo
        );

        contenido.setStrokingColor(
                new Color(210, 215, 220)
        );

        contenido.moveTo(45, y - 7);
        contenido.lineTo(550, y - 7);
        contenido.stroke();

        return y - 29;
    }

    /**
     * Dibuja una fila de etiqueta y valor.
     */
    private float fila(
            PDPageContentStream contenido,
            String etiqueta,
            String valor,
            float y) throws IOException {

        contenido.setNonStrokingColor(GRIS);

        escribir(
                contenido,
                FUENTE_NEGRITA,
                9,
                50,
                y,
                etiqueta
        );

        contenido.setNonStrokingColor(NEGRO);

        escribir(
                contenido,
                FUENTE,
                9,
                205,
                y,
                ajustarTexto(valor, 340)
        );

        return y - 19;
    }

    /**
     * Ajusta el contenido al ancho disponible.
     */
    private String ajustarTexto(
            String valor,
            float anchoMaximo) throws IOException {

        String texto = normalizar(valor);

        while (!texto.isEmpty()
                && FUENTE.getStringWidth(texto) / 1000f * 9
                > anchoMaximo) {

            texto = texto.substring(0, texto.length() - 1);
        }

        String original = normalizar(valor);

        if (!texto.equals(original)) {

            while (!texto.isEmpty()
                    && FUENTE.getStringWidth(
                            texto + "...") / 1000f * 9
                    > anchoMaximo) {

                texto = texto.substring(
                        0, texto.length() - 1
                );
            }

            return texto + "...";
        }

        return texto;
    }

    /**
     * Convierte texto a caracteres compatibles
     * con las fuentes estándar de PDF.
     */
    private String normalizar(String valor) {

        if (valor == null) {
            return "";
        }

        String texto = Normalizer.normalize(
                valor,
                Normalizer.Form.NFD
        );

        texto = texto.replaceAll(
                "\\p{M}+",
                ""
        );

        texto = texto.replaceAll(
                "[^\\x20-\\x7E]",
                " "
        );

        return texto;
    }

    private String texto(String valor) {

        if (valor == null || valor.isBlank()) {
            return "No registrado";
        }

        return valor.trim();
    }

    private String numero(BigDecimal valor) {

        if (valor == null) {
            return "No registrado";
        }

        return valor.setScale(
                2, RoundingMode.HALF_UP
        ).toPlainString();
    }

    private String soles(BigDecimal valor) {

        if (valor == null) {
            return "No registrado";
        }

        return "S/ " + numero(valor);
    }

    private String fecha(LocalDateTime valor) {

        if (valor == null) {
            return "No registrada";
        }

        return valor.format(FORMATO_FECHA);
    }

    private String descripcionEstado(Integer estado) {

        if (estado == null) {
            return "DESCONOCIDO";
        }

        return switch (estado) {
            case 0 -> "0 - EMITIDO";
            case 1 -> "1 - AUTORIZADO";
            case 3 -> "3 - USADO";
            case 4 -> "4 - ANULADO";
            default -> estado + " - NO DEFINIDO";
        };
    }
}
