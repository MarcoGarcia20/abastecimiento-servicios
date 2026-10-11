-- ==========================================================
-- SCRIPT COMPLETO DE BASE DE DATOS: abastecimiento
-- Rubro: Lacteos y Derivados
-- Curso: Sistemas Orientados a Servicios (SOA)
-- ==========================================================

-- PASO 1: Crear la base de datos (ejecutar en pgAdmin conectado a 'postgres')
-- Si ya la creaste, omite esta linea.
CREATE DATABASE abastecimiento;

-- ==========================================================
-- PASO 2: Conectarse a la base de datos 'abastecimiento'
-- y ejecutar las siguientes tablas e inserciones:
-- ==========================================================

-- 1. Tabla Tipo de Articulo (Categorias)
CREATE TABLE IF NOT EXISTS tipo_articulo (
    id_tipo_articulo SERIAL PRIMARY KEY,
    descripcion VARCHAR(100) NOT NULL
);

-- 2. Tabla Unidad de Medida
CREATE TABLE IF NOT EXISTS unidad_medida (
    id_unidad_medida SERIAL PRIMARY KEY,
    descripcion VARCHAR(50) NOT NULL
);

-- 3. Tabla Proveedor
CREATE TABLE IF NOT EXISTS proveedor (
    id_proveedor SERIAL PRIMARY KEY,
    ruc VARCHAR(11) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL
);

-- 4. Tabla Articulo (Relacion con las 3 tablas anteriores)
CREATE TABLE IF NOT EXISTS articulo (
    id_articulo SERIAL PRIMARY KEY,
    descripcion VARCHAR(150) NOT NULL,
    precio NUMERIC(10, 2) NOT NULL,
    id_tipo_articulo INTEGER NOT NULL REFERENCES tipo_articulo(id_tipo_articulo),
    id_unidad_medida INTEGER NOT NULL REFERENCES unidad_medida(id_unidad_medida),
    id_proveedor INTEGER NOT NULL REFERENCES proveedor(id_proveedor)
);

-- ==========================================================
-- PASO 3: Insercion de Datos de Ejemplo (Lacteos y Derivados)
-- ==========================================================

-- Tipos de Articulo
INSERT INTO tipo_articulo (id_tipo_articulo, descripcion) VALUES
(1, 'Leches y Bebidas Lácteas'),
(2, 'Quesos Madurados y Frescos'),
(3, 'Yogures y Probióticos'),
(4, 'Mantequillas y Cremas')
ON CONFLICT (id_tipo_articulo) DO NOTHING;

-- Unidades de Medida
INSERT INTO unidad_medida (id_unidad_medida, descripcion) VALUES
(1, 'Litro (L)'),
(2, 'Mililitro (ml)'),
(3, 'Kilogramo (kg)'),
(4, 'Gramo (g)'),
(5, 'Unidad (und)')
ON CONFLICT (id_unidad_medida) DO NOTHING;

-- Proveedores
INSERT INTO proveedor (id_proveedor, ruc, nombre) VALUES
(1, '20100010001', 'Distribuidora Láctea del Norte S.A.C.'),
(2, '20200020002', 'Lácteos y Derivados San Antonio E.I.R.L.'),
(3, '20300030003', 'Agroindustrias Ganaderas del Sur S.A.')
ON CONFLICT (id_proveedor) DO NOTHING;

-- Articulos (Lacteos)
INSERT INTO articulo (id_articulo, descripcion, precio, id_tipo_articulo, id_unidad_medida, id_proveedor) VALUES
(1, 'Leche Entera Pasteurizada 1L', 4.50, 1, 1, 1),
(2, 'Leche Evaporada 400g', 3.80, 1, 4, 1),
(3, 'Queso Fresco Pasteurizado 1kg', 22.00, 2, 3, 2),
(4, 'Queso Gouda laminado 250g', 12.50, 2, 4, 2),
(5, 'Yogurt Bebible Fresa 1L', 6.20, 3, 1, 1),
(6, 'Yogurt Griego Natural 500g', 9.90, 3, 4, 3),
(7, 'Mantequilla con Sal 200g', 8.00, 4, 4, 3),
(8, 'Crema de Leche para Repostería 946ml', 14.50, 4, 2, 2)
ON CONFLICT (id_articulo) DO NOTHING;

-- Sincronizar secuencias seriales de PostgreSQL
SELECT setval('tipo_articulo_id_tipo_articulo_seq', (SELECT COALESCE(MAX(id_tipo_articulo), 1) FROM tipo_articulo));
SELECT setval('unidad_medida_id_unidad_medida_seq', (SELECT COALESCE(MAX(id_unidad_medida), 1) FROM unidad_medida));
SELECT setval('proveedor_id_proveedor_seq', (SELECT COALESCE(MAX(id_proveedor), 1) FROM proveedor));
SELECT setval('articulo_id_articulo_seq', (SELECT COALESCE(MAX(id_articulo), 1) FROM articulo));
