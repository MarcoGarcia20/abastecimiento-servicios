
package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.LogisVales;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface LogisValesRepository
        extends JpaRepository<LogisVales, String> {

    /**
     * Busca todos los vales asociados a una factura.
     *
     * @param codigoFactura Código de la factura.
     * @return Lista de vales asociados.
     */
    List<LogisVales> findByCodigoFactura(
            Integer codigoFactura
    );

    /**
     * Busca vales de un estado determinado
     * que todavía no tienen factura asociada.
     *
     * Ejemplo:
     * Estado 3 = USADO.
     */
    List<LogisVales> findByEstadoValeAndCodigoFacturaIsNull(
            Integer estadoVale
    );

    /**
     * Busca múltiples vales mediante sus códigos.
     *
     * @param codigosVales Colección de códigos de vales.
     * @return Lista de vales encontrados.
     */
    List<LogisVales> findByCodigoValeIn(
            Collection<String> codigosVales
    );

    /**
     * Busca vales según su estado.
     *
     * Estados:
     * 0 = EMITIDO
     * 1 = AUTORIZADO
     * 2 = CONSUMIDO
     * 3 = USADO
     * 4 = ANULADO
     */
    List<LogisVales> findByEstadoVale(
            Integer estadoVale
    );

    /**
     * Busca vales pertenecientes a un proveedor.
     *
     * @param codProveedor RUC del proveedor.
     * @return Lista de vales del proveedor.
     */
    List<LogisVales> findByCodProveedor(
            String codProveedor
    );

    /**
     * Busca vales vinculados a un contrato.
     *
     * @param nroContrato Código del contrato.
     * @return Lista de vales del contrato.
     */
    List<LogisVales> findByNroContrato(
            String nroContrato
    );

    /**
     * Obtiene un vale aplicando un bloqueo pesimista
     * de escritura en PostgreSQL.
     *
     * Este método debe invocarse dentro de una
     * transacción activa (@Transactional).
     *
     * Protege las operaciones de asociación y
     * desasociación de facturas.
     *
     * @param codigo Código del vale.
     * @return Vale encontrado, si existe.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT v
            FROM LogisVales v
            WHERE v.codigoVale = :codigo
            """)
    Optional<LogisVales> buscarPorCodigoConBloqueo(
            @Param("codigo") String codigo
    );
}
