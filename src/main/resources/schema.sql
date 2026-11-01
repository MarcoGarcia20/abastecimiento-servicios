-- =============================================================================
-- SISTEMA DE GESTIÓN Y CONTROL DE VALES DE COMBUSTIBLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS zonal (
    id_zona CHAR(2) PRIMARY KEY,
    nom_zona VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS localidad (
    id_localidad CHAR(2) PRIMARY KEY,
    nom_localidad VARCHAR(100) NOT NULL,
    id_zona CHAR(2) NOT NULL REFERENCES zonal(id_zona)
);

CREATE TABLE IF NOT EXISTS centro_costo (
    cod_centro_costo VARCHAR(20) PRIMARY KEY,
    descripcion VARCHAR(150) NOT NULL
);

CREATE TABLE IF NOT EXISTS unidad_organizativa (
    cod_uni_organizativa VARCHAR(15) PRIMARY KEY,
    unidad_organizativa VARCHAR(150) NOT NULL,
    estado SMALLINT DEFAULT 1
);

CREATE TABLE IF NOT EXISTS persona (
    codigo_persona CHAR(8) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    ap_paterno VARCHAR(100) NOT NULL,
    ap_materno VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS trabajador (
    dni CHAR(8) PRIMARY KEY REFERENCES persona(codigo_persona),
    cod_estado SMALLINT DEFAULT 1,
    centro_costo VARCHAR(20) NOT NULL REFERENCES centro_costo(cod_centro_costo),
    cod_uni_organizativa VARCHAR(15) NOT NULL REFERENCES unidad_organizativa(cod_uni_organizativa)
);

CREATE TABLE IF NOT EXISTS proveedor (
    cod_proveedor CHAR(11) PRIMARY KEY,
    razon_social VARCHAR(150) NOT NULL
);

CREATE TABLE IF NOT EXISTS logis_contrato_vale (
    cod_contrato VARCHAR(20) PRIMARY KEY,
    ruc CHAR(11) NOT NULL REFERENCES proveedor(cod_proveedor),
    monto_total NUMERIC(14, 2) NOT NULL,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    observacion TEXT,
    estado SMALLINT DEFAULT 1
);

CREATE TABLE IF NOT EXISTS logis_unidad_maquinaria (
    codigo INT PRIMARY KEY,
    descripcion VARCHAR(150) NOT NULL,
    tipo_vehiculo VARCHAR(50) NOT NULL,
    placa VARCHAR(10) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS logis_vales (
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
