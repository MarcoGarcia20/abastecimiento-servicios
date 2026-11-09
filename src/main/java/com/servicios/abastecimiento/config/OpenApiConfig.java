package com.servicios.abastecimiento.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("API RESTful - Control de Vales de Combustible y Liquidación de Facturas")
                        .version("1.0.0")
                        .description("Servicio Web RESTful para la gestión logística y liquidación contable: Asociación de Facturas Comerciales con Vales de Suministro de Combustible. " +
                                "Curso de Sistemas Orientados a Servicios (SOA) - Universidad Nacional de Piura (UNP)."));
    }
}
