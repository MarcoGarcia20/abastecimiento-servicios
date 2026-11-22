-- =============================================================================
-- SISTEMA LOGÍSTICA360 - DATOS DE PRUEBA (02_datos_prueba.sql)
-- =============================================================================

SET client_encoding = 'UTF8';

-- 1. ESTADOS DEL VALE (0: EMITIDO, 1: AUTORIZADO, 3: USADO, 4: ANULADO)
INSERT INTO public.estado_vale (codigo, descripcion) VALUES
(0, 'EMITIDO'),
(1, 'AUTORIZADO'),
(3, 'USADO'),
(4, 'ANULADO');

-- 2. ZONALES
INSERT INTO public.zonal (id_zona, nom_zona) VALUES
('01', 'PIURA'),
('02', 'CHULUCANAS'),
('03', 'PAITA'),
('04', 'SULLANA'),
('05', 'TALARA'),
('08', 'SECHURA');

-- 3. LOCALIDADES
INSERT INTO public.localidad (id_localidad, nom_localidad, id_zona) VALUES
('01', 'ZONAL PIURA', '01'),
('02', 'PIURA', '01'),
('03', 'CATACAOS', '01'),
('04', 'LAS LOMAS', '01'),
('05', 'CASTILLA', '01'),
('07', 'ZONAL CHULUCANAS', '02'),
('08', 'CHULUCANAS', '02'),
('09', 'MORROPON', '02'),
('12', 'ZONAL PAITA', '03'),
('13', 'PAITA', '03'),
('27', 'ZONAL SULLANA', '04'),
('28', 'SULLANA', '04'),
('36', 'ZONAL TALARA', '05'),
('37', 'TALARA-PARIÑAS', '05'),
('46', 'SEDE CENTRAL', '01'),
('47', 'ZONAL SECHURA', '08'),
('48', 'SECHURA', '08');

-- 4. CENTROS DE COSTO
INSERT INTO public.centro_costo (cod_centro_costo, descripcion) VALUES
('90211101', 'PLANTA DE TRATAMIENTO CURUMUY UBICADO: PIURA'),
('90211212', 'POZO PACHITEA UBICADO: PIURA'),
('90211213', 'POZO SAN PEDRO UBICADO: PIURA'),
('90211214', 'POZO LOS ALGARROBOS UBICADO: PIURA'),
('90211215', 'POZO VICUS UBICADO: PIURA'),
('90212204', 'RESERVORIO URB. LOS JAZMINES PNP UBICADO: PIURA'),
('90212205', 'RESERVORIO A.H. SANTA ROSA UBICADO: PIURA'),
('90212211', 'RESERVORIO LOS ALGARROBOS'),
('90214101', 'GASTOS GERENCIA DE INGENIERIA'),
('90214201', 'GASTOS DE CONTROL OPERACIONAL'),
('90214301', 'GASTOS DE PROCESO DE SUPERVISION DE POZOS'),
('90321109', 'CAMARA DE BOMBEO CONDOMINIO CATACAOS');

-- 5. UNIDADES ORGANIZATIVAS
INSERT INTO public.unidad_organizativa (cod_uni_organizativa, unidad_organizativa, estado) VALUES
('0710', 'GERENCIA DE INGENIERIA', true),
('0790', 'SUBGERENCIA OBRAS', true),
('0791', 'SUBGERENCIA ESTUDIOS Y PROYECTOS', true),
('0792', 'SUBGERENCIA SUPERVISION DE OBRAS', true),
('0800', 'GERENCIA DE OPERACIONES', true),
('0810', 'JEFATURA ZONAL PIURA', true),
('0820', 'COORDINACION COMERCIAL PIURA', true),
('0826', 'EQUIPO FUNCIONAL PROCESO ATENCION AL CLIENTE PIURA', true),
('0830', 'DEPARTAMENTO ADMINISTRATIVO-PAITA', true),
('0840', 'COORDINACION OPERACION Y MANTENIMIENTO', true);

-- 6. CARGOS (Con jerarquía para distinguir Chofer Operativo vs Jefes Autorizadores)
INSERT INTO public.cargo (cod_cargo, nombre, nivel_jerarquia, estado) VALUES
('CHOFER', 'Chofer Operativo', 1, true),
('JEFE', 'Jefe de Área / Supervisor Autorizador', 2, true),
('OPERADOR', 'Operador de Atención y Despacho', 1, true),
('CONTADOR', 'Analista de Contabilidad y Liquidación', 1, true);

-- 7. PERSONAS Y TRABAJADORES (Varios Choferes y Más de un Jefe)
INSERT INTO public.persona (codigo_persona, nombre, ap_paterno, ap_materno) VALUES
(1, 'CARLOS', 'GARCIA', 'PEREZ'),
(2, 'JUAN', 'PEREZ', 'GOMEZ'),
(3, 'MARIO', 'SANTOS', 'RAMOS'),
(4, 'ROBERTO', 'SANDOVAL', 'VEGA'),
(5, 'ELENA', 'CASTILLO', 'MENDOZA'),
(6, 'LUIS', 'BANCES', 'TORRES'),
(7, 'ANA', 'ROJAS', 'DIAZ');

SELECT pg_catalog.setval('public.persona_codigo_persona_seq', 7, true);

INSERT INTO public.trabajador (dni, codigo_persona, cod_cargo, cod_estado, centro_costo, cod_uni_organizativa) VALUES
('99999999', 1, 'CHOFER', true, '90211101', '0710'),
('41223344', 2, 'CHOFER', true, '90211212', '0840'),
('45667788', 3, 'CHOFER', true, '90214201', '0800'),
('40112233', 4, 'JEFE', true, '90214101', '0810'),
('40889900', 5, 'JEFE', true, '90214301', '0800'),
('42334455', 6, 'OPERADOR', true, '90211101', '0840'),
('43445566', 7, 'CONTADOR', true, '90214101', '0830');

-- 8. PROVEEDORES (ESTACIONES DE SERVICIO / GRIFOS)
INSERT INTO public.proveedor (cod_proveedor, razon_social) VALUES
('20100032458', 'GRIFOSA S.A.C.'),
('20100075858', 'GRIFO SAN IGNACIO S.A.C.'),
('20102931387', 'GRIFO VIGMA S.R.L.'),
('20102995946', 'GRIFO AVILA S.C.R.LTDA.'),
('20172425632', 'GRIFOS MORI SOCIEDAD ANONIMA CERRADA.');

-- 9. CATÁLOGO DE SUMINISTROS (COMBUSTIBLES Y LISTA DE PRECIOS REFERENCIAL DEL DÍA)
INSERT INTO public.suministro (id_suministro, descripcion, unidad_medida, precio_referencial, estado) VALUES
('COMB-001', 'DIESEL B5 S-50 UV', 'GALON', 18.50, true),
('COMB-002', 'GASOHOL REGULAR 90 PLUS', 'GALON', 16.20, true),
('COMB-003', 'GASOHOL PREMIUM 95 PLUS', 'GALON', 17.90, true);

-- 10. CONTRATOS Y PRECIOS PACTADOS EN EL CONTRATO
INSERT INTO public.logis_contrato_vale (cod_contrato, ruc, monto_total, fecha_inicio, fecha_fin, observacion, estado) VALUES
('CTR-202601', '20100032458', 50000.00, '2026-01-01', '2026-12-31', 'Contrato anual abastecimiento Diesel y Gasohol - Grifosa', true),
('CTR-202602', '20100075858', 35000.00, '2026-01-01', '2026-12-31', 'Contrato suministro flota operativa - San Ignacio', true),
('CTR-202603', '20172425632', 45000.00, '2026-01-01', '2026-12-31', 'Contrato suministro supervisión pozos - Grifos Mori', true),
('CTR-202604', '20102931387', 25000.00, '2026-01-01', '2026-12-31', 'Contrato suministro emergencia - Grifo Vigma', true);

INSERT INTO public.logis_contrato_detalle (cod_contrato, id_suministro, precio_contrato, estado) VALUES
('CTR-202601', 'COMB-001', 17.80, true),
('CTR-202601', 'COMB-002', 15.60, true),
('CTR-202602', 'COMB-001', 18.10, true),
('CTR-202602', 'COMB-002', 15.80, true),
('CTR-202602', 'COMB-003', 17.40, true),
('CTR-202603', 'COMB-001', 17.90, true),
('CTR-202603', 'COMB-002', 12.30, true),
('CTR-202603', 'COMB-003', 16.90, true),
('CTR-202604', 'COMB-001', 17.95, true);

-- 11. UNIDADES MÓVILES Y MAQUINARIA
INSERT INTO public.logis_unidad_maquinaria (codigo, descripcion, tipo_vehiculo, placa) VALUES
(1, 'CAMIONETA TOYOTA HILUX 4X4', 'CAMIONETA', 'PRB-001'),
(2, 'CAMIONETA NISSAN FRONTIER 4X4', 'CAMIONETA', 'P1A-852'),
(3, 'VOLQUETE VOLVO FMX 440', 'VOLQUETE', 'T5B-741'),
(4, 'CISTERNA DE AGUA 5000 GAL', 'CISTERNA', 'P3C-963');

SELECT pg_catalog.setval('public.logis_unidad_maquinaria_codigo_seq', 4, true);

-- 12. VALES DE PRUEBA (Cubre todos los estados y casos de negocio)
INSERT INTO public.logis_vales (
    codigo_vale, cod_zonal, cod_localidad, cod_proveedor, nrocontrato,
    cod_trabajador, fecha_emision, id_suministro, cantidad_emitida, precio,
    cod_centrocosto, codigo_unidad, estado_vale, observacion,
    fecha_consumo, cantidad_consumida, precio_real, importe, ticket,
    usuario, usuario_autoriza, fecha_autorizacion, codigo_factura,
    observacion_anulacion, fecha_operacion_autorizacion, fecha_anulacion,
    estado_comprobante, estado
) VALUES
-- 1. EMITIDO (0): Generado por chofer 41223344 con contrato CTR-202601 (precio contrato S/ 17.80). Listo para que un Jefe lo autorice.
('2026110001', '01', '02', '20100032458', 'CTR-202601', '41223344', '2026-11-08 08:20:00', 'COMB-001', 20.00, 17.80, '90211101', 1, 0, 'Inspección Planta Curumuy (Emitido por Chofer)', NULL, NULL, NULL, NULL, NULL, '41223344', NULL, NULL, NULL, NULL, NULL, NULL, false, true),

-- 2. AUTORIZADO (1): Emitido por chofer 41223344 y autorizado por Jefe 40112233 (20 galones autorizados). Listo para Atención (ej. consumir 15 y cerrarse con ticket autogenerado).
('2026110002', '01', '02', '20100032458', 'CTR-202601', '41223344', '2026-11-08 09:00:00', 'COMB-001', 20.00, 17.80, '90211101', 2, 1, 'Operación Pozo Pachitea (Autorizado por Jefe Sandoval)', NULL, NULL, NULL, NULL, NULL, '41223344', '40112233', '2026-11-08 09:30:00', NULL, NULL, NULL, NULL, false, true),

-- 3. USADO (3) SIN FACTURA: Autorizó 20 galones, consumió 15 galones y ahí se cerró. Ticket autogenerado TCK-2026-00001. Listo para Asociar Factura.
('2026110003', '01', '02', '20100032458', 'CTR-202601', '41223344', '2026-11-08 10:00:00', 'COMB-001', 20.00, 17.80, '90211101', 1, 3, 'Comisión Catacaos (20 autorizados, 15 usados y cerrado)', '2026-11-08 11:15:00', 15.00, 17.80, 267.00, 'TCK-2026-00001', '41223344', '40112233', '2026-11-08 10:20:00', NULL, NULL, '2026-11-08 11:15:00', NULL, true, true),

-- 4. USADO (3) SIN FACTURA: Mismo proveedor GRIFOSA, listo para asociar en lote con 2026110003.
('2026110004', '01', '05', '20100032458', 'CTR-202601', '45667788', '2026-11-08 12:00:00', 'COMB-002', 10.00, 15.60, '90214201', 2, 3, 'Supervisión Reservorio Castilla', '2026-11-08 13:30:00', 10.00, 15.60, 156.00, 'TCK-2026-00002', '45667788', '40889900', '2026-11-08 12:20:00', NULL, NULL, '2026-11-08 13:30:00', NULL, true, true),

-- 5. USADO (3) YA FACTURADO (Factura 1055): Proveedor Grifos Mori.
('2026110005', '01', '05', '20172425632', 'CTR-202603', '45667788', '2026-11-08 14:00:00', 'COMB-002', 15.00, 12.30, '90214301', 3, 3, 'Supervisión de Pozos - Facturado', '2026-11-08 15:10:00', 13.00, 12.30, 159.90, 'TCK-2026-00003', '45667788', '40112233', '2026-11-08 14:15:00', 1055, NULL, '2026-11-08 15:10:00', NULL, true, true),

-- 6. ANULADO (4): Era un vale autorizado que no se llegó a usar y fue anulado.
('2026110006', '01', '02', '20100032458', 'CTR-202601', '99999999', '2026-11-08 16:00:00', 'COMB-001', 10.00, 17.80, '90211101', 1, 4, 'Vale anulado antes de consumo', NULL, NULL, NULL, NULL, NULL, '99999999', '40889900', '2026-11-08 16:10:00', NULL, 'La unidad móvil no realizó el recorrido programado', NULL, '2026-11-08 16:30:00', false, true);
