-- =============================================================================
-- SISTEMA DE GESTIÓN Y CONTROL DE VALES DE COMBUSTIBLE (LOGÍSTICA)
-- Base de Datos: PostgreSQL
-- =============================================================================

DROP TABLE IF EXISTS logis_vales CASCADE;
DROP TABLE IF EXISTS logis_unidad_maquinaria CASCADE;
DROP TABLE IF EXISTS logis_contrato_vale CASCADE;
DROP TABLE IF EXISTS proveedor CASCADE;
DROP TABLE IF EXISTS trabajador CASCADE;
DROP TABLE IF EXISTS persona CASCADE;
DROP TABLE IF EXISTS unidad_organizativa CASCADE;
DROP TABLE IF EXISTS centro_costo CASCADE;
DROP TABLE IF EXISTS localidad CASCADE;
DROP TABLE IF EXISTS zonal CASCADE;

-- 1. TABLAS MAESTRAS GEOGRÁFICAS
CREATE TABLE zonal (
    id_zona CHAR(2) PRIMARY KEY,
    nom_zona VARCHAR(100) NOT NULL
);

CREATE TABLE localidad (
    id_localidad CHAR(2) PRIMARY KEY,
    nom_localidad VARCHAR(100) NOT NULL,
    id_zona CHAR(2) NOT NULL REFERENCES zonal(id_zona)
);

-- 2. TABLAS ORGANIZACIONALES Y CENTROS DE COSTO
CREATE TABLE centro_costo (
    cod_centro_costo VARCHAR(20) PRIMARY KEY,
    descripcion VARCHAR(150) NOT NULL
);

CREATE TABLE unidad_organizativa (
    cod_uni_organizativa VARCHAR(15) PRIMARY KEY,
    unidad_organizativa VARCHAR(150) NOT NULL,
    estado SMALLINT DEFAULT 1
);

-- 3. PERSONAL Y TRABAJADORES
CREATE TABLE persona (
    codigo_persona CHAR(8) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    ap_paterno VARCHAR(100) NOT NULL,
    ap_materno VARCHAR(100) NOT NULL
);

CREATE TABLE trabajador (
    dni CHAR(8) PRIMARY KEY REFERENCES persona(codigo_persona),
    cod_estado SMALLINT DEFAULT 1,
    centro_costo VARCHAR(20) NOT NULL REFERENCES centro_costo(cod_centro_costo),
    cod_uni_organizativa VARCHAR(15) NOT NULL REFERENCES unidad_organizativa(cod_uni_organizativa)
);

-- 4. PROVEEDORES (ESTACIONES DE SERVICIO / GRIFOS)
CREATE TABLE proveedor (
    cod_proveedor CHAR(11) PRIMARY KEY,
    razon_social VARCHAR(150) NOT NULL
);

-- 5. CONTRATOS MARCO DE SUMINISTRO
CREATE TABLE logis_contrato_vale (
    cod_contrato VARCHAR(20) PRIMARY KEY,
    ruc CHAR(11) NOT NULL REFERENCES proveedor(cod_proveedor),
    monto_total NUMERIC(14, 2) NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    observacion TEXT,
    estado SMALLINT DEFAULT 1
);

-- 6. FLOTA DE VEHÍCULOS Y MAQUINARIA
CREATE TABLE logis_unidad_maquinaria (
    codigo INT PRIMARY KEY,
    descripcion VARCHAR(150) NOT NULL,
    tipo_vehiculo VARCHAR(50) NOT NULL,
    placa VARCHAR(10) NOT NULL UNIQUE
);

-- 7. TABLA TRANSACCIONAL PRINCIPAL: VALES DE COMBUSTIBLE
CREATE TABLE logis_vales (
    codigo_vale CHAR(10) PRIMARY KEY,
    cod_zonal CHAR(2) NOT NULL REFERENCES zonal(id_zona),
    cod_localidad CHAR(2) NOT NULL REFERENCES localidad(id_localidad),
    cod_proveedor CHAR(11) NOT NULL REFERENCES proveedor(cod_proveedor),
    nro_contrato VARCHAR(20) NOT NULL REFERENCES logis_contrato_vale(cod_contrato),
    cod_trabajador CHAR(8) NOT NULL REFERENCES trabajador(dni),
    fecha_emision TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_suministro VARCHAR(20) NOT NULL,
    cantidad_emitida NUMERIC(14, 2) NOT NULL,
    precio NUMERIC(14, 2) NOT NULL,
    cod_centrocosto VARCHAR(20) NOT NULL REFERENCES centro_costo(cod_centro_costo),
    codigo_unidad INT NOT NULL REFERENCES logis_unidad_maquinaria(codigo),
    estado_vale INT NOT NULL DEFAULT 0,
    observacion TEXT,
    fecha_consumo TIMESTAMP,
    cantidad_consumida NUMERIC(14, 2),
    precio_real NUMERIC(14, 2),
    importe NUMERIC(14, 2),
    ticket VARCHAR(20),
    estado_comprobante BOOLEAN DEFAULT FALSE,
    usuario CHAR(8),
    fecha_operacion_autorizacion TIMESTAMP,
    codigo_factura INT,
    fecha_anulacion TIMESTAMP,
    observacion_anulacion TEXT
);

-- SEED DATA
INSERT INTO zonal (id_zona, nom_zona) VALUES 
('01', 'Zonal Piura'),
('02', 'Zonal Sullana');

INSERT INTO localidad (id_localidad, nom_localidad, id_zona) VALUES 
('01', 'Piura Centro', '01'),
('02', 'Castilla', '01'),
('03', 'Sullana Ciudad', '02');

INSERT INTO centro_costo (cod_centro_costo, descripcion) VALUES 
('CC-OPERACIONES', 'Operaciones y Mantenimiento de Redes'),
('CC-TRANSPORTE', 'Gerencia de Transporte y Logística');

INSERT INTO unidad_organizativa (cod_uni_organizativa, unidad_organizativa, estado) VALUES 
('UO-LOG', 'Subgerencia de Logística', 1),
('UO-OBRAS', 'Gerencia de Obras e Infraestructura', 1);

INSERT INTO persona (codigo_persona, nombre, ap_paterno, ap_materno) VALUES 
('40556677', 'Carlos', 'Garcia', 'Perez'),
('41223344', 'Juan', 'Perez', 'Gomez'),
('45667788', 'Mario', 'Santos', 'Ramos');

INSERT INTO trabajador (dni, cod_estado, centro_costo, cod_uni_organizativa) VALUES 
('40556677', 1, 'CC-TRANSPORTE', 'UO-LOG'),
('41223344', 1, 'CC-OPERACIONES', 'UO-OBRAS'),
('45667788', 1, 'CC-OPERACIONES', 'UO-OBRAS');

INSERT INTO proveedor (cod_proveedor, razon_social) VALUES 
('20100055441', 'Estación de Servicios Grau S.A.C.'),
('20400088992', 'PetroPerú Servicentro Piura E.I.R.L.');

INSERT INTO logis_contrato_vale (cod_contrato, ruc, monto_total, fecha_inicio, fecha_fin, observacion, estado) VALUES 
('CTR-2026-01', '20100055441', 50000.00, '2026-01-01', '2026-12-31', 'Contrato anual abastecimiento Diesel y Gasolina', 1);

INSERT INTO logis_unidad_maquinaria (codigo, descripcion, tipo_vehiculo, placa) VALUES 
(101, 'Camioneta Toyota Hilux 4x4', 'Camioneta', 'P1A-852'),
(102, 'Volquete Volvo FMX 440', 'Volquete', 'T5B-741'),
(103, 'Cisterna de Agua 5000 gal', 'Cisterna', 'P3C-963');

-- Vales de prueba
INSERT INTO logis_vales (codigo_vale, cod_zonal, cod_localidad, cod_proveedor, nro_contrato, cod_trabajador, id_suministro, cantidad_emitida, precio, cod_centrocosto, codigo_unidad, estado_vale, observacion, usuario)
VALUES ('2026110001', '01', '01', '20100055441', 'CTR-2026-01', '41223344', 'DIESEL-B5', 20.00, 16.50, 'CC-OPERACIONES', 101, 0, 'Salida a inspección Catacaos', '40556677');

INSERT INTO logis_vales (codigo_vale, cod_zonal, cod_localidad, cod_proveedor, nro_contrato, cod_trabajador, id_suministro, cantidad_emitida, precio, cod_centrocosto, codigo_unidad, estado_vale, observacion, usuario, fecha_operacion_autorizacion)
VALUES ('2026110002', '01', '01', '20100055441', 'CTR-2026-01', '41223344', 'DIESEL-B5', 30.00, 16.50, 'CC-OPERACIONES', 102, 1, 'Traslado de material Sullana', '40556677', '2026-11-01 08:30:00');

INSERT INTO logis_vales (codigo_vale, cod_zonal, cod_localidad, cod_proveedor, nro_contrato, cod_trabajador, id_suministro, cantidad_emitida, precio, cod_centrocosto, codigo_unidad, estado_vale, observacion, usuario, fecha_operacion_autorizacion, fecha_consumo, cantidad_consumida, precio_real, importe, ticket, estado_comprobante, codigo_factura)
VALUES 
('2026110003', '01', '01', '20100055441', 'CTR-2026-01', '41223344', 'DIESEL-B5', 25.00, 16.50, 'CC-OPERACIONES', 101, 3, 'Comisión Bajo Piura', '40556677', '2026-11-01 07:00:00', '2026-11-01 09:15:00', 25.00, 16.50, 412.50, 'TCK-001254', TRUE, NULL),
('2026110004', '01', '02', '20100055441', 'CTR-2026-01', '45667788', 'DIESEL-B5', 40.00, 16.50, 'CC-OPERACIONES', 102, 3, 'Mantenimiento colector Castilla', '40556677', '2026-11-01 07:30:00', '2026-11-01 10:00:00', 40.00, 16.50, 660.00, 'TCK-001258', TRUE, NULL);

INSERT INTO logis_vales (codigo_vale, cod_zonal, cod_localidad, cod_proveedor, nro_contrato, cod_trabajador, id_suministro, cantidad_emitida, precio, cod_centrocosto, codigo_unidad, estado_vale, observacion, usuario, fecha_operacion_autorizacion, fecha_consumo, cantidad_consumida, precio_real, importe, ticket, estado_comprobante, codigo_factura)
VALUES ('2026110005', '01', '01', '20100055441', 'CTR-2026-01', '41223344', 'DIESEL-B5', 15.00, 16.50, 'CC-OPERACIONES', 103, 3, 'Riego de obra', '40556677', '2026-10-25 08:00:00', '2026-10-25 09:00:00', 15.00, 16.50, 247.50, 'TCK-000984', TRUE, 888);
