-- =============================================================================
-- SISTEMA LOGÍSTICA360 - DATOS DE PRUEBA COMPLETOS 2026 (02_datos_prueba.sql)
-- Cubre los 12 meses del año, los 3 combustibles, 4 estados y todos los flujos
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

-- 6. CARGOS (Jerarquía: Chofer Operativo vs Jefes Autorizadores vs Operador vs Contador)
INSERT INTO public.cargo (cod_cargo, nombre, nivel_jerarquia, estado) VALUES
('CHOFER', 'Chofer Operativo', 1, true),
('JEFE', 'Jefe de Área / Supervisor Autorizador', 2, true),
('OPERADOR', 'Operador de Atención y Despacho', 1, true),
('CONTADOR', 'Analista de Contabilidad y Liquidación', 1, true);

-- 7. PERSONAS Y TRABAJADORES (3 Choferes, 2 Jefes, 1 Operador, 1 Contador)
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

-- 9. CATÁLOGO DE SUMINISTROS (COMBUSTIBLES Y LISTA DE PRECIOS REFERENCIAL)
INSERT INTO public.suministro (id_suministro, descripcion, unidad_medida, precio_referencial, estado) VALUES
('COMB-001', 'DIESEL B5 S-50 UV', 'GALON', 18.50, true),
('COMB-002', 'GASOHOL REGULAR 90 PLUS', 'GALON', 16.20, true),
('COMB-003', 'GASOHOL PREMIUM 95 PLUS', 'GALON', 17.90, true);

-- 10. CONTRATOS Y PRECIOS PACTADOS POR SUMINISTRO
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

-- 12. VALES DE PRUEBA (28 vales: 22 USADOS de Ene a Dic 2026 + 2 EMITIDOS + 2 AUTORIZADOS + 2 ANULADOS)
INSERT INTO public.logis_vales (
    codigo_vale, cod_zonal, cod_localidad, cod_proveedor, nrocontrato,
    cod_trabajador, fecha_emision, id_suministro, cantidad_emitida, precio,
    cod_centrocosto, codigo_unidad, estado_vale, observacion,
    fecha_consumo, cantidad_consumida, precio_real, importe, ticket,
    usuario, usuario_autoriza, fecha_autorizacion, codigo_factura,
    observacion_anulacion, fecha_operacion_autorizacion, fecha_anulacion,
    estado_comprobante, estado
) VALUES
-- === ENERO 2026 (Factura 1001 - GRIFOSA) ===
('2026010001', '01', '02', '20100032458', 'CTR-202601', '41223344', '2026-01-10 08:15:00', 'COMB-001', 30.00, 17.80, '90211101', 3, 3, 'Mantenimiento de redes Planta Curumuy', '2026-01-10 10:30:00', 28.00, 17.80, 498.40, 'TCK-2026-00001', '41223344', '40112233', '2026-01-10 09:00:00', 1001, NULL, '2026-01-10 10:30:00', NULL, true, true),
('2026010002', '01', '05', '20100032458', 'CTR-202601', '45667788', '2026-01-22 09:00:00', 'COMB-002', 20.00, 15.60, '90214201', 1, 3, 'Inspección operativa Castilla', '2026-01-22 11:20:00', 18.00, 15.60, 280.80, 'TCK-2026-00002', '45667788', '40889900', '2026-01-22 09:40:00', 1001, NULL, '2026-01-22 11:20:00', NULL, true, true),

-- === FEBRERO 2026 (Factura 1002 - SAN IGNACIO) ===
('2026020003', '03', '13', '20100075858', 'CTR-202602', '99999999', '2026-02-14 07:50:00', 'COMB-001', 35.00, 18.10, '90211212', 4, 3, 'Distribución cisterna zona Paita', '2026-02-14 09:45:00', 32.00, 18.10, 579.20, 'TCK-2026-00003', '99999999', '40112233', '2026-02-14 08:20:00', 1002, NULL, '2026-02-14 09:45:00', NULL, true, true),

-- === MARZO 2026 (Facturas 1003 GRIFOSA y 1004 GRIFOS MORI) ===
('2026030004', '01', '03', '20100032458', 'CTR-202601', '41223344', '2026-03-08 08:00:00', 'COMB-001', 45.00, 17.80, '90321109', 3, 3, 'Atención emergencia cámara bombeo Catacaos', '2026-03-08 10:15:00', 42.00, 17.80, 747.60, 'TCK-2026-00004', '41223344', '40112233', '2026-03-08 08:35:00', 1003, NULL, '2026-03-08 10:15:00', NULL, true, true),
('2026030005', '04', '28', '20172425632', 'CTR-202603', '45667788', '2026-03-19 09:10:00', 'COMB-003', 25.00, 16.90, '90214101', 2, 3, 'Supervisión técnica obras Sullana', '2026-03-19 11:00:00', 25.00, 16.90, 422.50, 'TCK-2026-00005', '45667788', '40889900', '2026-03-19 09:45:00', 1004, NULL, '2026-03-19 11:00:00', NULL, true, true),

-- === ABRIL 2026 (Facturas 1005 SAN IGNACIO y 1006 VIGMA) ===
('2026040006', '01', '02', '20100075858', 'CTR-202602', '99999999', '2026-04-06 08:30:00', 'COMB-002', 30.00, 15.80, '90211213', 1, 3, 'Mantenimiento preventivo Pozo San Pedro', '2026-04-06 10:40:00', 26.00, 15.80, 410.80, 'TCK-2026-00006', '99999999', '40889900', '2026-04-06 09:10:00', 1005, NULL, '2026-04-06 10:40:00', NULL, true, true),
('2026040007', '02', '08', '20102931387', 'CTR-202604', '41223344', '2026-04-21 07:45:00', 'COMB-001', 25.00, 17.95, '90211214', 4, 3, 'Apoyo cisterna Chulucanas', '2026-04-21 10:05:00', 22.00, 17.95, 394.90, 'TCK-2026-00007', '41223344', '40112233', '2026-04-21 08:15:00', 1006, NULL, '2026-04-21 10:05:00', NULL, true, true),

-- === MAYO 2026 (Factura 1007 - GRIFOSA) ===
('2026050008', '01', '05', '20100032458', 'CTR-202601', '45667788', '2026-05-15 08:20:00', 'COMB-001', 40.00, 17.80, '90212204', 3, 3, 'Transporte materiales Reservorio Los Jazmines', '2026-05-15 11:00:00', 36.00, 17.80, 640.80, 'TCK-2026-00008', '45667788', '40112233', '2026-05-15 09:05:00', 1007, NULL, '2026-05-15 11:00:00', NULL, true, true),

-- === JUNIO 2026 (Facturas 1008 GRIFOS MORI y 1009 SAN IGNACIO) ===
('2026060009', '05', '37', '20172425632', 'CTR-202603', '41223344', '2026-06-11 08:00:00', 'COMB-001', 35.00, 17.90, '90214301', 3, 3, 'Supervisión de pozos Talara-Pariñas', '2026-06-11 10:25:00', 35.00, 17.90, 626.50, 'TCK-2026-00009', '41223344', '40889900', '2026-06-11 08:40:00', 1008, NULL, '2026-06-11 10:25:00', NULL, true, true),
('2026060010', '01', '46', '20100075858', 'CTR-202602', '99999999', '2026-06-24 09:30:00', 'COMB-003', 20.00, 17.40, '90214101', 2, 3, 'Comisión Gerencia de Ingeniería Sede Central', '2026-06-24 11:45:00', 18.00, 17.40, 313.20, 'TCK-2026-00010', '99999999', '40112233', '2026-06-24 10:00:00', 1009, NULL, '2026-06-24 11:45:00', NULL, true, true),

-- === JULIO 2026 (Factura 1010 - GRIFOSA en lote) ===
('2026070011', '01', '02', '20100032458', 'CTR-202601', '41223344', '2026-07-09 07:30:00', 'COMB-001', 50.00, 17.80, '90211101', 4, 3, 'Abastecimiento intensivo campañas julio', '2026-07-09 09:50:00', 48.00, 17.80, 854.40, 'TCK-2026-00011', '41223344', '40112233', '2026-07-09 08:10:00', 1010, NULL, '2026-07-09 09:50:00', NULL, true, true),
('2026070012', '01', '03', '20100032458', 'CTR-202601', '45667788', '2026-07-23 08:45:00', 'COMB-002', 30.00, 15.60, '90212205', 1, 3, 'Recorrido cuadrilla Reservorio Santa Rosa', '2026-07-23 11:10:00', 28.00, 15.60, 436.80, 'TCK-2026-00012', '45667788', '40889900', '2026-07-23 09:20:00', 1010, NULL, '2026-07-23 11:10:00', NULL, true, true),

-- === AGOSTO 2026 (Factura 1011 - VIGMA) ===
('2026080013', '08', '48', '20102931387', 'CTR-202604', '99999999', '2026-08-17 08:10:00', 'COMB-001', 40.00, 17.95, '90211215', 3, 3, 'Despliegue maquinaria zonal Sechura', '2026-08-17 10:30:00', 38.00, 17.95, 682.10, 'TCK-2026-00013', '99999999', '40889900', '2026-08-17 08:50:00', 1011, NULL, '2026-08-17 10:30:00', NULL, true, true),

-- === SEPTIEMBRE 2026 (Factura 1012 - SAN IGNACIO en lote) ===
('2026090014', '01', '02', '20100075858', 'CTR-202602', '41223344', '2026-09-07 08:00:00', 'COMB-001', 35.00, 18.10, '90212211', 4, 3, 'Limpieza y soporte Reservorio Los Algarrobos', '2026-09-07 10:20:00', 30.00, 18.10, 543.00, 'TCK-2026-00014', '41223344', '40112233', '2026-09-07 08:40:00', 1012, NULL, '2026-09-07 10:20:00', NULL, true, true),
('2026090015', '04', '28', '20100075858', 'CTR-202602', '45667788', '2026-09-21 09:15:00', 'COMB-003', 25.00, 17.40, '90214101', 2, 3, 'Auditoría técnica zonal Sullana', '2026-09-21 11:30:00', 22.00, 17.40, 382.80, 'TCK-2026-00015', '45667788', '40889900', '2026-09-21 09:50:00', 1012, NULL, '2026-09-21 11:30:00', NULL, true, true),

-- === OCTUBRE 2026 (Factura 1013 - GRIFOS MORI en lote) ===
('2026100016', '01', '05', '20172425632', 'CTR-202603', '99999999', '2026-10-10 08:05:00', 'COMB-001', 45.00, 17.90, '90214301', 3, 3, 'Mantenimiento pozos sector Castilla', '2026-10-10 10:15:00', 40.00, 17.90, 716.00, 'TCK-2026-00016', '99999999', '40112233', '2026-10-10 08:40:00', 1013, NULL, '2026-10-10 10:15:00', NULL, true, true),
('2026100017', '01', '46', '20172425632', 'CTR-202603', '45667788', '2026-10-25 09:00:00', 'COMB-002', 35.00, 12.30, '90214201', 1, 3, 'Control operacional rutas urbanas', '2026-10-25 11:10:00', 30.00, 12.30, 369.00, 'TCK-2026-00017', '45667788', '40889900', '2026-10-25 09:35:00', 1013, NULL, '2026-10-25 11:10:00', NULL, true, true),

-- === NOVIEMBRE 2026 (1 facturado en 1055 + 2 pendientes de factura GRIFOSA) ===
('2026110018', '01', '05', '20172425632', 'CTR-202603', '45667788', '2026-11-05 09:00:00', 'COMB-003', 25.00, 16.90, '90214301', 2, 3, 'Supervisión de pozos - Factura 1055', '2026-11-05 11:15:00', 24.00, 16.90, 405.60, 'TCK-2026-00018', '45667788', '40112233', '2026-11-05 09:30:00', 1055, NULL, '2026-11-05 11:15:00', NULL, true, true),
('2026110019', '01', '02', '20100032458', 'CTR-202601', '41223344', '2026-11-12 08:30:00', 'COMB-001', 30.00, 17.80, '90211101', 1, 3, 'Comisión Catacaos (25 de 30 gal usados y cerrado)', '2026-11-12 10:15:00', 25.00, 17.80, 445.00, 'TCK-2026-00019', '41223344', '40112233', '2026-11-12 09:00:00', NULL, NULL, '2026-11-12 10:15:00', NULL, true, true),
('2026110020', '01', '05', '20100032458', 'CTR-202601', '45667788', '2026-11-18 10:00:00', 'COMB-002', 20.00, 15.60, '90214201', 2, 3, 'Supervisión Reservorio Castilla (Pendiente factura)', '2026-11-18 11:45:00', 20.00, 15.60, 312.00, 'TCK-2026-00020', '45667788', '40889900', '2026-11-18 10:25:00', NULL, NULL, '2026-11-18 11:45:00', NULL, true, true),

-- === DICIEMBRE 2026 (2 pendientes de factura SAN IGNACIO - para probar filtro por proveedor) ===
('2026120021', '03', '13', '20100075858', 'CTR-202602', '99999999', '2026-12-03 08:15:00', 'COMB-001', 30.00, 18.10, '90211212', 3, 3, 'Cierre anual operaciones Paita (Pendiente factura)', '2026-12-03 10:10:00', 26.00, 18.10, 470.60, 'TCK-2026-00021', '99999999', '40112233', '2026-12-03 08:45:00', NULL, NULL, '2026-12-03 10:10:00', NULL, true, true),
('2026120022', '01', '02', '20100075858', 'CTR-202602', '41223344', '2026-12-09 09:00:00', 'COMB-003', 20.00, 17.40, '90214101', 1, 3, 'Inspección gerencial cierre de año (Pendiente factura)', '2026-12-09 11:05:00', 18.00, 17.40, 313.20, 'TCK-2026-00022', '41223344', '40889900', '2026-12-09 09:30:00', NULL, NULL, '2026-12-09 11:05:00', NULL, true, true),

-- === VALES EMITIDOS (0) — Listos para Autorizar o Anular ===
('2026110023', '01', '02', '20100032458', 'CTR-202601', '41223344', '2026-11-20 08:20:00', 'COMB-001', 20.00, 17.80, '90211101', 1, 0, 'Inspección Planta Curumuy (Pendiente autorización)', NULL, NULL, NULL, NULL, NULL, '41223344', NULL, NULL, NULL, NULL, NULL, NULL, false, true),
('2026110024', '03', '13', '20100075858', 'CTR-202602', '45667788', '2026-11-21 09:10:00', 'COMB-003', 15.00, 17.40, '90214101', 2, 0, 'Visita técnica Paita (Pendiente autorización)', NULL, NULL, NULL, NULL, NULL, '45667788', NULL, NULL, NULL, NULL, NULL, NULL, false, true),

-- === VALES AUTORIZADOS (1) — Listos para Registrar Atención ===
('2026110025', '01', '02', '20100032458', 'CTR-202601', '41223344', '2026-11-21 10:00:00', 'COMB-001', 20.00, 17.80, '90211212', 2, 1, 'Operación Pozo Pachitea (Autorizado por Jefe Sandoval)', NULL, NULL, NULL, NULL, NULL, '41223344', '40112233', '2026-11-21 10:20:00', NULL, NULL, NULL, NULL, false, true),
('2026110026', '01', '05', '20172425632', 'CTR-202603', '99999999', '2026-11-22 08:30:00', 'COMB-002', 25.00, 12.30, '90214201', 1, 1, 'Control operacional Castilla (Autorizado por Jefe Castillo)', NULL, NULL, NULL, NULL, NULL, '99999999', '40889900', '2026-11-22 08:55:00', NULL, NULL, NULL, NULL, false, true),

-- === VALES ANULADOS (4) — Historial de anulaciones ===
('2026110027', '01', '02', '20100032458', 'CTR-202601', '99999999', '2026-11-15 15:00:00', 'COMB-001', 10.00, 17.80, '90211101', 1, 4, 'Vale autorizado anulado antes de atención', NULL, NULL, NULL, NULL, NULL, '99999999', '40889900', '2026-11-15 15:15:00', NULL, 'La unidad móvil no realizó el recorrido programado', NULL, '2026-11-15 15:40:00', false, true),
('2026110028', '02', '08', '20102995946', NULL, '41223344', '2026-11-19 14:10:00', 'COMB-002', 12.00, 16.20, '90211214', 2, 4, 'Vale sin contrato anulado en emisión', NULL, NULL, NULL, NULL, NULL, '41223344', NULL, NULL, NULL, 'Vehículo ingresó a mantenimiento preventivo', NULL, '2026-11-19 14:35:00', false, true);

-- 13. CUENTAS DE USUARIO DEMO (Contraseña para todas las cuentas demo: 123456, cifrada con BCrypt)
INSERT INTO public.usuario_sistema (dni, correo, password_hash, activo) VALUES
('99999999', 'carlos.garcia@logistica360.com', '$2a$10$zL3bTyGq0G3fPDea0T2nbue66KbZZte0kh9Nd/8wLUmFeBYhBu29.', true),
('41223344', 'juan.perez@logistica360.com', '$2a$10$zL3bTyGq0G3fPDea0T2nbue66KbZZte0kh9Nd/8wLUmFeBYhBu29.', true),
('45667788', 'mario.santos@logistica360.com', '$2a$10$zL3bTyGq0G3fPDea0T2nbue66KbZZte0kh9Nd/8wLUmFeBYhBu29.', true),
('40112233', 'roberto.sandoval@logistica360.com', '$2a$10$zL3bTyGq0G3fPDea0T2nbue66KbZZte0kh9Nd/8wLUmFeBYhBu29.', true),
('40889900', 'elena.castillo@logistica360.com', '$2a$10$zL3bTyGq0G3fPDea0T2nbue66KbZZte0kh9Nd/8wLUmFeBYhBu29.', true),
('42334455', 'luis.bances@logistica360.com', '$2a$10$zL3bTyGq0G3fPDea0T2nbue66KbZZte0kh9Nd/8wLUmFeBYhBu29.', true),
('43445566', 'ana.rojas@logistica360.com', '$2a$10$zL3bTyGq0G3fPDea0T2nbue66KbZZte0kh9Nd/8wLUmFeBYhBu29.', true);
