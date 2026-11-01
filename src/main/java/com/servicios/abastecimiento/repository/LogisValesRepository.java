package com.servicios.abastecimiento.repository;

import com.servicios.abastecimiento.model.LogisVales;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LogisValesRepository extends JpaRepository<LogisVales, String> {

    // Buscar vales asignados a un número de factura específico
    List<LogisVales> findByCodigoFactura(Integer codigoFactura);

    // Buscar vales que están atendidos (estado = 3) y pendientes de facturar (codigo_factura IS NULL)
    List<LogisVales> findByEstadoValeAndCodigoFacturaIsNull(Integer estadoVale);

    // Buscar vales por lista de códigos
    List<LogisVales> findByCodigoValeIn(List<String> codigosVales);

    // Buscar vales por estado (0: emitido, 1: autorizado, 3: usado, 4: anulado)
    List<LogisVales> findByEstadoVale(Integer estadoVale);
}
