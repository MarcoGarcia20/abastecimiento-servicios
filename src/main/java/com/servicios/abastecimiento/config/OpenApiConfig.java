package com.servicios.abastecimiento.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("API RESTful - Gestión de Abastecimiento y Lácteos")
                        .version("1.0.0")
                        .description("Servicios Web RESTful para el control de inventario de artículos, categorías, unidades de medida y proveedores. Proyecto de Sistemas Orientados a Servicios (SOA).")
                        .contact(new Contact()
                                .name("UNIVERSIDAD NACIONAL DE PIURA - UNP")
                                .email("estudiante@unp.edu.pe")));
    }
}