
package com.servicios.abastecimiento.service;

import com.servicios.abastecimiento.dto.CatalogoResponse;
import com.servicios.abastecimiento.exception.BusinessRuleException;
import com.servicios.abastecimiento.repository.CatalogosRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class CatalogosService {

    private final CatalogosRepository catalogosRepository;

    public CatalogosService(
            CatalogosRepository catalogosRepository) {

        this.catalogosRepository = catalogosRepository;
    }

    /**
     * 1. Obtener todas las zonales.
     */
    public List<CatalogoResponse> listarZonales() {

        return catalogosRepository.listarZonales();
    }

    /**
     * 2. Obtener localidades según la zonal.
     */
    public List<CatalogoResponse> listarLocalidades(
            String codigoZonal) {

        String codigo = limpiar(codigoZonal);

        if (codigo.isEmpty()) {
            throw new BusinessRuleException(
                    "Debe seleccionar una zonal."
            );
        }

        if (codigo.length() > 2) {
            throw new BusinessRuleException(
                    "El código de zonal no puede "
                    + "superar 2 caracteres."
            );
        }

        return catalogosRepository.listarLocalidades(codigo);
    }

    /**
     * 3. Obtener proveedores.
     */
    public List<CatalogoResponse> listarProveedores() {

        return catalogosRepository.listarProveedores();
    }

    /**
     * 4. Obtener contratos de un proveedor.
     */
    public List<CatalogoResponse> listarContratos(
            String codigoProveedor) {

        String codigo = limpiar(codigoProveedor);

        if (!codigo.matches("\\d{11}")) {
            throw new BusinessRuleException(
                    "El RUC del proveedor debe "
                    + "contener exactamente 11 dígitos."
            );
        }

        return catalogosRepository.listarContratos(codigo);
    }

    /**
     * 5. Obtener trabajadores.
     */
    public List<CatalogoResponse> listarTrabajadores() {

        return catalogosRepository.listarTrabajadores();
    }

    /**
     * 6. Obtener centros de costo.
     */
    public List<CatalogoResponse> listarCentrosCosto() {

        return catalogosRepository.listarCentrosCosto();
    }

    /**
     * 7. Obtener unidades móviles.
     */
    public List<CatalogoResponse> listarUnidadesMoviles() {

        return catalogosRepository.listarUnidadesMoviles();
    }

    /**
     * Normalizar parámetros de entrada.
     */
    private String limpiar(String valor) {

        return valor == null ? "" : valor.trim();
    }
}
