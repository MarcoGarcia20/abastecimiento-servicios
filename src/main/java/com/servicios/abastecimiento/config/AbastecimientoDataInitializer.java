package com.servicios.abastecimiento.config;

import com.servicios.abastecimiento.model.Articulo;
import com.servicios.abastecimiento.model.Proveedor;
import com.servicios.abastecimiento.model.TipoArticulo;
import com.servicios.abastecimiento.model.UnidadMedida;
import com.servicios.abastecimiento.repository.ArticuloRepository;
import com.servicios.abastecimiento.repository.ProveedorRepository;
import com.servicios.abastecimiento.repository.TipoArticuloRepository;
import com.servicios.abastecimiento.repository.UnidadMedidaRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.util.List;

@Configuration
public class AbastecimientoDataInitializer {

    @Bean
    CommandLineRunner inicializarDatosLacteos(ArticuloRepository articuloRepository,
                                             TipoArticuloRepository tipoArticuloRepository,
                                             UnidadMedidaRepository unidadMedidaRepository,
                                             ProveedorRepository proveedorRepository) {
        return args -> {
            long count = articuloRepository.count();
            if (count == 0) {
                // 1. Tipos de artículo
                TipoArticulo tipoLeches = tipoArticuloRepository.save(new TipoArticulo(1, "Leches y Bebidas Lácteas"));
                TipoArticulo tipoQuesos = tipoArticuloRepository.save(new TipoArticulo(2, "Quesos Madurados y Frescos"));
                TipoArticulo tipoYogures = tipoArticuloRepository.save(new TipoArticulo(3, "Yogures y Probióticos"));
                TipoArticulo tipoMantequillas = tipoArticuloRepository.save(new TipoArticulo(4, "Mantequillas y Cremas"));

                // 2. Unidades de medida
                UnidadMedida umLitro = unidadMedidaRepository.save(new UnidadMedida(1, "Litro (L)"));
                UnidadMedida umMililitro = unidadMedidaRepository.save(new UnidadMedida(2, "Mililitro (ml)"));
                UnidadMedida umKilo = unidadMedidaRepository.save(new UnidadMedida(3, "Kilogramo (kg)"));
                UnidadMedida umGramo = unidadMedidaRepository.save(new UnidadMedida(4, "Gramo (g)"));
                UnidadMedida umUnidad = unidadMedidaRepository.save(new UnidadMedida(5, "Unidad (und)"));

                // 3. Proveedores
                Proveedor prov1 = proveedorRepository.save(new Proveedor(1, "20100010001", "Distribuidora Láctea del Norte S.A.C."));
                Proveedor prov2 = proveedorRepository.save(new Proveedor(2, "20200020002", "Lácteos y Derivados San Antonio E.I.R.L."));
                Proveedor prov3 = proveedorRepository.save(new Proveedor(3, "20300030003", "Agroindustrias Ganaderas del Sur S.A."));

                // 4. Artículos (Lácteos)
                articuloRepository.saveAll(List.of(
                        new Articulo(1, "Leche Entera Pasteurizada 1L", new BigDecimal("4.50"), tipoLeches, umLitro, prov1),
                        new Articulo(2, "Leche Evaporada 400g", new BigDecimal("3.80"), tipoLeches, umGramo, prov1),
                        new Articulo(3, "Queso Fresco Pasteurizado 1kg", new BigDecimal("22.00"), tipoQuesos, umKilo, prov2),
                        new Articulo(4, "Queso Gouda laminado 250g", new BigDecimal("12.50"), tipoQuesos, umGramo, prov2),
                        new Articulo(5, "Yogurt Bebible Fresa 1L", new BigDecimal("6.20"), tipoYogures, umLitro, prov1),
                        new Articulo(6, "Yogurt Griego Natural 500g", new BigDecimal("9.90"), tipoYogures, umGramo, prov3),
                        new Articulo(7, "Mantequilla con Sal 200g", new BigDecimal("8.00"), tipoMantequillas, umGramo, prov3),
                        new Articulo(8, "Crema de Leche para Repostería 946ml", new BigDecimal("14.50"), tipoMantequillas, umMililitro, prov2)
                ));
            }
        };
    }
}
