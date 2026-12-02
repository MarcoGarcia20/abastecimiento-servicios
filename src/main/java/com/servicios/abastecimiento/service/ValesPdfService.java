package com.servicios.abastecimiento.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import com.servicios.abastecimiento.dto.GastoConsultaResponse;
import com.servicios.abastecimiento.exception.ResourceNotFoundException;
import com.servicios.abastecimiento.model.LogisVales;
import com.servicios.abastecimiento.repository.LogisValesRepository;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
public class ValesPdfService {

    private static final PDType1Font FUENTE =
            new PDType1Font(Standard14Fonts.FontName.HELVETICA);

    private static final PDType1Font FUENTE_NEGRITA =
            new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);

    private static final Color CARBON = new Color(20, 23, 31);
    private static final Color NARANJA = new Color(234, 88, 12);
    private static final Color GRIS = new Color(95, 105, 118);
    private static final Color NEGRO = new Color(28, 32, 38);
    private static final Color LINEA = new Color(220, 224, 230);

    private static final String[] MESES = {
            "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
            "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    };

    private static final DateTimeFormatter FORMATO_FECHA =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");

    private final LogisValesRepository valesRepository;
    private final ValesConsultaService consultaService;

    public ValesPdfService(
            LogisValesRepository valesRepository,
            ValesConsultaService consultaService) {
        this.valesRepository = valesRepository;
        this.consultaService = consultaService;
    }

    @Transactional(readOnly = true)
    public byte[] generarPdf(String codigoVale) throws IOException {
        return generarPdf(codigoVale, "https://logistica360-82b0.onrender.com");
    }

    /**
     * Genera un PDF A4 oficial con código QR verificable, huella digital y firma manuscrita (si existe).
     */
    @Transactional(readOnly = true)
    public byte[] generarPdf(String codigoVale, String baseUrl) throws IOException {

        if (codigoVale == null || codigoVale.isBlank() || codigoVale.trim().length() > 10) {
            throw new IllegalArgumentException("Debe indicar un código de vale válido.");
        }

        String codigo = codigoVale.trim();
        LogisVales vale = valesRepository
                .findById(codigo)
                .orElseThrow(() -> new ResourceNotFoundException("No existe el vale: " + codigo));

        String urlVerificacion = limpiarBaseUrl(baseUrl) + "/verificar/" + vale.getCodigoVale();
        String huella = calcularHuellaDigital(vale);

        try (PDDocument documento = new PDDocument();
             ByteArrayOutputStream salida = new ByteArrayOutputStream()) {

            PDPage pagina = new PDPage(PDRectangle.A4);
            documento.addPage(pagina);

            PDImageXObject qrImage = generarQrImage(documento, urlVerificacion, 200);
            PDImageXObject firmaChoferImage = decodificarFirmaImage(documento, vale.getFirmaChofer());
            PDImageXObject firmaImage = decodificarFirmaImage(documento, vale.getFirmaAutorizador());

            try (PDPageContentStream contenido = new PDPageContentStream(documento, pagina)) {

                float anchoPagina = pagina.getMediaBox().getWidth();

                // 1. Cabecera Energía & Precisión (Carbón + franja Naranja + QR verificable)
                contenido.setNonStrokingColor(CARBON);
                contenido.addRect(0, 742, anchoPagina, 100);
                contenido.fill();

                contenido.setNonStrokingColor(NARANJA);
                contenido.addRect(0, 738, anchoPagina, 4);
                contenido.fill();

                contenido.setNonStrokingColor(Color.WHITE);
                escribir(contenido, FUENTE_NEGRITA, 18, 45, 804, "LOGISTICA360 · VALE DE COMBUSTIBLE");
                escribir(contenido, FUENTE, 10, 45, 784, "COMPROBANTE OFICIAL DE ABASTECIMIENTO Y CONTROL DE FLOTA");
                escribir(contenido, FUENTE_NEGRITA, 9, 45, 760,
                        "VALE N° " + texto(vale.getCodigoVale()) + "  |  ESTADO: " + descripcionEstado(vale.getEstadoVale()));

                // Marco blanco + Código QR en cabecera derecha
                if (qrImage != null) {
                    contenido.setNonStrokingColor(Color.WHITE);
                    contenido.addRect(anchoPagina - 118, 750, 76, 84);
                    contenido.fill();
                    contenido.drawImage(qrImage, anchoPagina - 114, 760, 68, 68);
                    contenido.setNonStrokingColor(CARBON);
                    escribir(contenido, FUENTE_NEGRITA, 6.2f, anchoPagina - 111, 753, "ESCANEAR VERIFICAR");
                }

                // 2. Datos Generales
                float y = 716;
                y = seccion(contenido, "DATOS GENERALES", y);
                y = fila(contenido, "Codigo de vale:", texto(vale.getCodigoVale()), y);
                y = fila(contenido, "Estado actual:", descripcionEstado(vale.getEstadoVale()), y);
                y = fila(contenido, "Fecha de emision:", fecha(vale.getFechaEmision()), y);
                y = fila(contenido, "Zonal / Localidad:", texto(vale.getCodZonal()) + " / " + texto(vale.getCodLocalidad()), y);
                y = fila(contenido, "Proveedor (RUC):", texto(vale.getCodProveedor()), y);
                y = fila(contenido, "Numero de contrato:", vale.getNroContrato() == null ? "S/C (Lista de precios)" : texto(vale.getNroContrato()), y);
                y = fila(contenido, "Chofer solicitante (DNI):", texto(vale.getCodTrabajador()), y);
                y = fila(contenido, "Jefe autorizador (DNI):", texto(vale.getUsuarioAutoriza()), y);
                y = fila(contenido, "Fecha de autorizacion:", fecha(vale.getFechaAutorizacion()), y);
                y = fila(contenido, "Centro de costo:", texto(vale.getCodCentrocosto()), y);
                y = fila(contenido, "Suministro / Unidad:", texto(vale.getIdSuministro()) + "  |  Unidad #" + (vale.getCodigoUnidad() == null ? "-" : vale.getCodigoUnidad()), y);
                y = fila(contenido, "Emitido / Precio emision:", numero(vale.getCantidadEmitida()) + " gal  @  " + soles(vale.getPrecio()), y);

                // 3. Atención y consumo
                y = seccion(contenido, "DATOS DE ATENCION Y CONSUMO", y - 6);
                y = fila(contenido, "Fecha de consumo:", fecha(vale.getFechaConsumo()), y);
                y = fila(contenido, "Galones consumidos:", numero(vale.getCantidadConsumida()), y);
                y = fila(contenido, "Precio real / Importe:", soles(vale.getPrecioReal()) + "   |   TOTAL: " + soles(vale.getImporte()), y);
                y = fila(contenido, "Ticket autogenerado:", texto(vale.getTicket()), y);
                y = fila(contenido, "Odometro registrado:", vale.getKilometraje() != null ? vale.getKilometraje().toPlainString() + " km" : "No registrado", y);

                // 4. Facturación y anulación
                y = seccion(contenido, "FACTURACION Y AUDITORIA", y - 6);
                y = fila(contenido, "Codigo de factura:", vale.getCodigoFactura() == null ? "Sin factura asociada" : "Factura N° " + vale.getCodigoFactura(), y);

                if (Integer.valueOf(4).equals(vale.getEstadoVale())) {
                    y = fila(contenido, "Anulacion:", fecha(vale.getFechaAnulacion()) + " · " + texto(vale.getObservacionAnulacion()), y);
                }

                // 5. Bloque de Firmas (con Firma Manuscrita Digital estampada si existe)
                float firmaBaseY = 104;
                contenido.setStrokingColor(LINEA);
                contenido.moveTo(55, firmaBaseY);
                contenido.lineTo(255, firmaBaseY);
                contenido.stroke();

                contenido.moveTo(335, firmaBaseY);
                contenido.lineTo(540, firmaBaseY);
                contenido.stroke();

                if (firmaChoferImage != null) {
                    contenido.drawImage(firmaChoferImage, 78, firmaBaseY + 6, 155, 52);
                }

                if (firmaImage != null) {
                    contenido.drawImage(firmaImage, 360, firmaBaseY + 6, 155, 52);
                }

                contenido.setNonStrokingColor(GRIS);
                escribir(contenido, FUENTE_NEGRITA, 8.5f, 95, firmaBaseY - 13, "CHOFER SOLICITANTE");
                escribir(contenido, FUENTE, 8, 88, firmaBaseY - 24,
                        "DNI: " + texto(vale.getCodTrabajador())
                                + (firmaChoferImage != null ? " (Firma Digital)" : ""));

                escribir(contenido, FUENTE_NEGRITA, 8.5f, 385, firmaBaseY - 13, "JEFE AUTORIZADOR");
                escribir(contenido, FUENTE, 8, 375, firmaBaseY - 24,
                        (vale.getUsuarioAutoriza() != null ? "DNI: " + vale.getUsuarioAutoriza() : "Pendiente de firma")
                                + (firmaImage != null ? " (Firma Digital)" : ""));

                // 6. Pie de página con huella digital verificable
                contenido.setStrokingColor(LINEA);
                contenido.moveTo(45, 62);
                contenido.lineTo(anchoPagina - 45, 62);
                contenido.stroke();

                contenido.setNonStrokingColor(GRIS);
                escribir(contenido, FUENTE, 8, 45, 48,
                        "Verificacion publica: " + ajustarTexto(urlVerificacion, 360));
                escribir(contenido, FUENTE, 8, 45, 35,
                        "Huella SHA-256: " + huella + "   |   Generado: " + fecha(LocalDateTime.now()));
            }

            documento.save(salida);
            return salida.toByteArray();
        }
    }

    /**
     * Genera un Reporte Gerencial PDF A4 con KPIs consolidados, desglose por combustible y evolución mensual.
     */
    @Transactional(readOnly = true)
    public byte[] generarReporteEjecutivoPdf(int anio, Integer mes) throws IOException {
        GastoConsultaResponse anual = consultaService.consultarGastosAnuales(anio);
        List<GastoConsultaResponse> mensuales = consultaService.consultarGastosMensuales(anio);
        List<GastoConsultaResponse> suministros = consultaService.consultarGastosPorSuministro(anio, mes);

        BigDecimal totalPeriodo = suministros.stream()
                .map(x -> x.getImporteTotal() != null ? x.getImporteTotal() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal galonesPeriodo = suministros.stream()
                .map(x -> x.getGalonesConsumidos() != null ? x.getGalonesConsumidos() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long valesPeriodo = suministros.stream()
                .mapToLong(x -> x.getCantidadVales() != null ? x.getCantidadVales() : 0L)
                .sum();

        String tituloPeriodo = (mes != null && mes >= 1 && mes <= 12)
                ? MESES[mes - 1].toUpperCase() + " " + anio
                : "EJERCICIO ANUAL " + anio;

        try (PDDocument doc = new PDDocument();
             ByteArrayOutputStream salida = new ByteArrayOutputStream()) {

            PDPage pagina = new PDPage(PDRectangle.A4);
            doc.addPage(pagina);

            try (PDPageContentStream contenido = new PDPageContentStream(doc, pagina)) {
                float ancho = pagina.getMediaBox().getWidth();

                contenido.setNonStrokingColor(CARBON);
                contenido.addRect(0, 748, ancho, 94);
                contenido.fill();

                contenido.setNonStrokingColor(NARANJA);
                contenido.addRect(0, 744, ancho, 4);
                contenido.fill();

                contenido.setNonStrokingColor(Color.WHITE);
                escribir(contenido, FUENTE_NEGRITA, 18, 45, 804, "LOGISTICA360 · REPORTE EJECUTIVO DE GASTOS");
                escribir(contenido, FUENTE, 11, 45, 782, "PERIODO ANALIZADO: " + tituloPeriodo);
                escribir(contenido, FUENTE, 8.5f, 45, 762, "Emitido el " + fecha(LocalDateTime.now()));

                float y = 716;
                y = seccion(contenido, "RESUMEN EJECUTIVO DE INDICADORES", y);
                y = fila(contenido, "Gasto del periodo:", soles(totalPeriodo), y);
                y = fila(contenido, "Galones despachados:", numero(galonesPeriodo) + " gal", y);
                y = fila(contenido, "Vales atendidos (USADO):", String.valueOf(valesPeriodo), y);
                y = fila(contenido, "Acumulado anual " + anio + ":", soles(anual.getImporteTotal()), y);

                y = seccion(contenido, "DESGLOSE POR COMBUSTIBLE", y - 10);
                if (suministros.isEmpty()) {
                    y = fila(contenido, "Detalle:", "Sin consumos registrados en el periodo.", y);
                } else {
                    for (GastoConsultaResponse s : suministros) {
                        y = fila(
                                contenido,
                                texto(s.getIdSuministro()) + ":",
                                (s.getCantidadVales() != null ? s.getCantidadVales() : 0) + " vales  |  "
                                        + numero(s.getGalonesConsumidos()) + " gal  |  "
                                        + soles(s.getImporteTotal()),
                                y
                        );
                    }
                }

                y = seccion(contenido, "EVOLUCION MENSUAL " + anio, y - 10);
                if (mensuales.isEmpty()) {
                    y = fila(contenido, "Detalle:", "Sin registros mensuales en " + anio + ".", y);
                } else {
                    for (GastoConsultaResponse m : mensuales) {
                        if (y < 90) {
                            break;
                        }
                        String nombreMes = (m.getMes() != null && m.getMes() >= 1 && m.getMes() <= 12)
                                ? MESES[m.getMes() - 1]
                                : "Mes " + m.getMes();
                        y = fila(
                                contenido,
                                nombreMes + ":",
                                (m.getCantidadVales() != null ? m.getCantidadVales() : 0) + " vales  |  "
                                        + numero(m.getGalonesConsumidos()) + " gal  |  "
                                        + soles(m.getImporteTotal()),
                                y
                        );
                    }
                }

                contenido.setStrokingColor(LINEA);
                contenido.moveTo(45, 62);
                contenido.lineTo(ancho - 45, 62);
                contenido.stroke();

                contenido.setNonStrokingColor(GRIS);
                escribir(contenido, FUENTE, 8.5f, 45, 45,
                        "Logistica360 · Control Integral de Abastecimiento de Combustible y Liquidacion de Facturas");
            }

            doc.save(salida);
            return salida.toByteArray();
        }
    }

    public static String calcularHuellaDigital(LogisVales vale) {
        try {
            String base = vale.getCodigoVale() + "|" + vale.getCodProveedor() + "|"
                    + vale.getCodTrabajador() + "|" + vale.getCantidadEmitida() + "|"
                    + vale.getEstadoVale() + "|" + (vale.getTicket() != null ? vale.getTicket() : "NONE");
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(base.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (int i = 0; i < 8; i++) {
                hex.append(String.format("%02X", digest[i]));
            }
            return hex.toString();
        } catch (Exception e) {
            return "VERIFIED-" + vale.getCodigoVale();
        }
    }

    private PDImageXObject generarQrImage(PDDocument doc, String contenido, int size) {
        try {
            Map<EncodeHintType, Object> hints = new EnumMap<>(EncodeHintType.class);
            hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M);
            hints.put(EncodeHintType.MARGIN, 1);

            BitMatrix matrix = new QRCodeWriter().encode(contenido, BarcodeFormat.QR_CODE, size, size, hints);
            BufferedImage img = new BufferedImage(size, size, BufferedImage.TYPE_INT_RGB);
            for (int x = 0; x < size; x++) {
                for (int y = 0; y < size; y++) {
                    img.setRGB(x, y, matrix.get(x, y) ? 0x14171F : 0xFFFFFF);
                }
            }
            return LosslessFactory.createFromImage(doc, img);
        } catch (Exception e) {
            return null;
        }
    }

    private PDImageXObject decodificarFirmaImage(PDDocument doc, String dataUrl) {
        if (dataUrl == null || !dataUrl.startsWith("data:image/")) {
            return null;
        }
        try {
            int comma = dataUrl.indexOf(',');
            if (comma < 0) {
                return null;
            }
            byte[] bytes = Base64.getDecoder().decode(dataUrl.substring(comma + 1));
            BufferedImage img = ImageIO.read(new ByteArrayInputStream(bytes));
            if (img == null) {
                return null;
            }
            return LosslessFactory.createFromImage(doc, img);
        } catch (Exception e) {
            return null;
        }
    }

    private String limpiarBaseUrl(String baseUrl) {
        if (baseUrl == null || baseUrl.isBlank()) {
            return "https://logistica360-82b0.onrender.com";
        }
        String trimmed = baseUrl.trim();
        return trimmed.endsWith("/") ? trimmed.substring(0, trimmed.length() - 1) : trimmed;
    }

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

    private float seccion(PDPageContentStream contenido, String titulo, float y) throws IOException {
        contenido.setNonStrokingColor(NARANJA);
        escribir(contenido, FUENTE_NEGRITA, 10.5f, 45, y, titulo);
        contenido.setStrokingColor(LINEA);
        contenido.moveTo(45, y - 6);
        contenido.lineTo(550, y - 6);
        contenido.stroke();
        return y - 24;
    }

    private float fila(PDPageContentStream contenido, String etiqueta, String valor, float y) throws IOException {
        contenido.setNonStrokingColor(GRIS);
        escribir(contenido, FUENTE_NEGRITA, 8.8f, 50, y, etiqueta);
        contenido.setNonStrokingColor(NEGRO);
        escribir(contenido, FUENTE, 8.8f, 205, y, ajustarTexto(valor, 340));
        return y - 17;
    }

    private String ajustarTexto(String valor, float anchoMaximo) throws IOException {
        String texto = normalizar(valor);
        while (!texto.isEmpty() && FUENTE.getStringWidth(texto) / 1000f * 9 > anchoMaximo) {
            texto = texto.substring(0, texto.length() - 1);
        }
        String original = normalizar(valor);
        if (!texto.equals(original)) {
            while (!texto.isEmpty() && FUENTE.getStringWidth(texto + "...") / 1000f * 9 > anchoMaximo) {
                texto = texto.substring(0, texto.length() - 1);
            }
            return texto + "...";
        }
        return texto;
    }

    private String normalizar(String valor) {
        if (valor == null) {
            return "";
        }
        String texto = Normalizer.normalize(valor, Normalizer.Form.NFD);
        texto = texto.replaceAll("\\p{M}+", "");
        texto = texto.replaceAll("[^\\x20-\\x7E]", " ");
        return texto;
    }

    private String texto(String valor) {
        return (valor == null || valor.isBlank()) ? "No registrado" : valor.trim();
    }

    private String numero(BigDecimal valor) {
        return valor == null ? "No registrado" : valor.setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private String soles(BigDecimal valor) {
        return valor == null ? "No registrado" : "S/ " + numero(valor);
    }

    private String fecha(LocalDateTime valor) {
        return valor == null ? "No registrada" : valor.format(FORMATO_FECHA);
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
