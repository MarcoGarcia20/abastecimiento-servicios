package com.servicios.abastecimiento.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Redirige las rutas del frontend React SPA hacia index.html sin interferir con /api/** ni Swagger UI.
 */
@Controller
public class SpaForwardController {

    @GetMapping({
            "/login",
            "/register",
            "/panel",
            "/registrar",
            "/autorizar",
            "/atencion",
            "/facturas",
            "/anular",
            "/pdf",
            "/gastos",
            "/antifraude",
            "/admin",
            "/perfil",
            "/verificar/{codigo}"
    })
    public String forwardSpaRoutes() {
        return "forward:/index.html";
    }

    @GetMapping("/pages/registrar.html")
    public String legacyRegistrar() {
        return "redirect:/registrar";
    }

    @GetMapping("/pages/autorizar.html")
    public String legacyAutorizar() {
        return "redirect:/autorizar";
    }

    @GetMapping("/pages/atencion.html")
    public String legacyAtencion() {
        return "redirect:/atencion";
    }

    @GetMapping("/pages/facturas.html")
    public String legacyFacturas() {
        return "redirect:/facturas";
    }

    @GetMapping("/pages/anular.html")
    public String legacyAnular() {
        return "redirect:/anular";
    }

    @GetMapping("/pages/pdf.html")
    public String legacyPdf() {
        return "redirect:/pdf";
    }

    @GetMapping("/pages/gastos.html")
    public String legacyGastos() {
        return "redirect:/gastos";
    }
}
