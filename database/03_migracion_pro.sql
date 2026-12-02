-- =============================================================================
-- SISTEMA LOGÍSTICA360 - MIGRACIÓN ADITIVA PRO (03_migracion_pro.sql)
-- Segura e idempotente: puede ejecutarse en BD local o en Render sin perder datos.
-- Agrega: Rol ADMIN, geolocalización de grifos, presupuestos, odómetro,
--         firma digital, evidencia fotográfica y bitácora de auditoría.
-- =============================================================================

SET client_encoding = 'UTF8';

-- 1. GEOLOCALIZACIÓN EN PROVEEDORES (GRIFOS EN MAPA INTERACTIVO)
ALTER TABLE public.proveedor ADD COLUMN IF NOT EXISTS latitud numeric(10,7);
ALTER TABLE public.proveedor ADD COLUMN IF NOT EXISTS longitud numeric(10,7);
ALTER TABLE public.proveedor ADD COLUMN IF NOT EXISTS direccion character varying(250);
ALTER TABLE public.proveedor ADD COLUMN IF NOT EXISTS cod_zonal character varying(2);
ALTER TABLE public.proveedor ADD COLUMN IF NOT EXISTS cod_localidad character varying(2);

UPDATE public.proveedor SET
    latitud = -5.1945000, longitud = -80.6328000,
    direccion = 'Av. Sánchez Cerro 1420, Piura', cod_zonal = '01', cod_localidad = '02'
WHERE cod_proveedor = '20100032458' AND latitud IS NULL;

UPDATE public.proveedor SET
    latitud = -5.0912000, longitud = -81.1065000,
    direccion = 'Carretera Panamericana Norte Km 1008, Paita', cod_zonal = '03', cod_localidad = '13'
WHERE cod_proveedor = '20100075858' AND latitud IS NULL;

UPDATE public.proveedor SET
    latitud = -5.1998000, longitud = -80.6184000,
    direccion = 'Av. Progreso 850, Castilla, Piura', cod_zonal = '01', cod_localidad = '05'
WHERE cod_proveedor = '20102931387' AND latitud IS NULL;

UPDATE public.proveedor SET
    latitud = -5.2681000, longitud = -80.6762000,
    direccion = 'Carretera Piura - Catacaos Km 6, Catacaos', cod_zonal = '01', cod_localidad = '03'
WHERE cod_proveedor = '20102995946' AND latitud IS NULL;

UPDATE public.proveedor SET
    latitud = -4.9039000, longitud = -80.6853000,
    direccion = 'Av. José de Lama 1150, Sullana', cod_zonal = '04', cod_localidad = '28'
WHERE cod_proveedor = '20172425632' AND latitud IS NULL;

-- Grifos adicionales para cubrir todas las zonales (Talara, Chulucanas y Sechura)
INSERT INTO public.proveedor (cod_proveedor, razon_social, latitud, longitud, direccion, cod_zonal, cod_localidad) VALUES
('20526184210', 'ESTACION TALARA NORTE S.A.C.', -4.5772000, -81.2719000, 'Av. Bolognesi 420, Talara-Pariñas', '05', '37'),
('20526391845', 'GRIFO ALTO PIURA CHULUCANAS S.R.L.', -5.0925000, -80.1625000, 'Jr. Cuzco 780, Chulucanas', '02', '08'),
('20526477129', 'SERVICENTRO BAHIA SECHURA S.A.C.', -5.5569000, -80.8222000, 'Av. Bayóvar Km 2, Sechura', '08', '48')
ON CONFLICT (cod_proveedor) DO NOTHING;

INSERT INTO public.logis_contrato_vale (cod_contrato, ruc, monto_total, fecha_inicio, fecha_fin, observacion, estado) VALUES
('CTR-202605', '20526184210', 30000.00, '2026-01-01', '2026-12-31', 'Contrato zonal Talara-Pariñas', true),
('CTR-202606', '20526391845', 22000.00, '2026-01-01', '2026-12-31', 'Contrato zonal Chulucanas', true)
ON CONFLICT (cod_contrato) DO NOTHING;

INSERT INTO public.logis_contrato_detalle (cod_contrato, id_suministro, precio_contrato, estado) VALUES
('CTR-202605', 'COMB-001', 17.70, true),
('CTR-202605', 'COMB-002', 15.50, true),
('CTR-202606', 'COMB-001', 18.00, true),
('CTR-202606', 'COMB-003', 17.20, true)
ON CONFLICT (cod_contrato, id_suministro) DO NOTHING;

-- 2. PRESUPUESTO MENSUAL EN CENTROS DE COSTO (SEMÁFORO PRESUPUESTAL)
ALTER TABLE public.centro_costo ADD COLUMN IF NOT EXISTS presupuesto_mensual numeric(14,2) DEFAULT 3000.00;

UPDATE public.centro_costo SET presupuesto_mensual = 2400.00 WHERE cod_centro_costo = '90211101';
UPDATE public.centro_costo SET presupuesto_mensual = 1800.00 WHERE cod_centro_costo = '90211212';
UPDATE public.centro_costo SET presupuesto_mensual = 1600.00 WHERE cod_centro_costo = '90211213';
UPDATE public.centro_costo SET presupuesto_mensual = 1600.00 WHERE cod_centro_costo = '90211214';
UPDATE public.centro_costo SET presupuesto_mensual = 1500.00 WHERE cod_centro_costo = '90211215';
UPDATE public.centro_costo SET presupuesto_mensual = 1500.00 WHERE cod_centro_costo = '90212204';
UPDATE public.centro_costo SET presupuesto_mensual = 1500.00 WHERE cod_centro_costo = '90212205';
UPDATE public.centro_costo SET presupuesto_mensual = 1500.00 WHERE cod_centro_costo = '90212211';
UPDATE public.centro_costo SET presupuesto_mensual = 2200.00 WHERE cod_centro_costo = '90214101';
UPDATE public.centro_costo SET presupuesto_mensual = 2000.00 WHERE cod_centro_costo = '90214201';
UPDATE public.centro_costo SET presupuesto_mensual = 1800.00 WHERE cod_centro_costo = '90214301';
UPDATE public.centro_costo SET presupuesto_mensual = 1400.00 WHERE cod_centro_costo = '90321109';

-- 3. ODÓMETRO, FIRMAS DIGITALES Y EVIDENCIA FOTOGRÁFICA EN VALES
ALTER TABLE public.logis_vales ADD COLUMN IF NOT EXISTS kilometraje numeric(10,1);
ALTER TABLE public.logis_vales ADD COLUMN IF NOT EXISTS firma_chofer text;
ALTER TABLE public.logis_vales ADD COLUMN IF NOT EXISTS firma_autorizador text;
ALTER TABLE public.logis_vales ADD COLUMN IF NOT EXISTS evidencia_foto text;

-- Poblar kilometrajes históricos coherentes por unidad para el ranking km/gal
WITH ranked AS (
    SELECT
        codigo_vale,
        codigo_unidad,
        ROW_NUMBER() OVER (PARTITION BY codigo_unidad ORDER BY fecha_consumo ASC, codigo_vale ASC) AS rn,
        COALESCE(cantidad_consumida, cantidad_emitida, 20) AS gal
    FROM public.logis_vales
    WHERE estado_vale = 3 AND kilometraje IS NULL
),
calc AS (
    SELECT
        codigo_vale,
        CASE codigo_unidad
            WHEN 1 THEN 42100.0 + (rn - 1) * 415.0
            WHEN 2 THEN 38600.0 + (rn - 1) * 385.0
            WHEN 3 THEN 85200.0 + (rn - 1) * 265.0
            WHEN 4 THEN 61400.0 + (rn - 1) * 240.0
            ELSE 25000.0 + (rn - 1) * 320.0
        END AS km_est
    FROM ranked
)
UPDATE public.logis_vales v
SET kilometraje = calc.km_est
FROM calc
WHERE v.codigo_vale = calc.codigo_vale
  AND v.kilometraje IS NULL;

-- 4. ROL ADMINISTRADOR DEL SISTEMA (ACCESO TOTAL) Y USUARIO DEMO ADMIN
INSERT INTO public.cargo (cod_cargo, nombre, nivel_jerarquia, estado)
VALUES ('ADMIN', 'Administrador del Sistema', 3, true)
ON CONFLICT (cod_cargo) DO UPDATE
SET nombre = EXCLUDED.nombre, nivel_jerarquia = 3, estado = true;

INSERT INTO public.persona (codigo_persona, nombre, ap_paterno, ap_materno)
SELECT 8, 'MARCO', 'GARCIA', 'ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM public.persona WHERE codigo_persona = 8);

SELECT pg_catalog.setval(
    'public.persona_codigo_persona_seq',
    GREATEST((SELECT COALESCE(MAX(codigo_persona), 1) FROM public.persona), 8),
    true
);

INSERT INTO public.trabajador (dni, codigo_persona, cod_cargo, cod_estado, centro_costo, cod_uni_organizativa)
VALUES ('40000001', 8, 'ADMIN', true, '90214101', '0800')
ON CONFLICT (dni) DO UPDATE SET cod_cargo = 'ADMIN', cod_estado = true;

INSERT INTO public.usuario_sistema (dni, correo, password_hash, activo)
VALUES (
    '40000001',
    'admin@logistica360.com',
    '$2a$10$zL3bTyGq0G3fPDea0T2nbue66KbZZte0kh9Nd/8wLUmFeBYhBu29.',
    true
)
ON CONFLICT (dni) DO NOTHING;

-- 5. TABLA DE BITÁCORA DE AUDITORÍA INMUTABLE
CREATE TABLE IF NOT EXISTS public.auditoria_sistema (
    id_auditoria bigserial NOT NULL,
    fecha_evento timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
    usuario_dni character varying(8),
    usuario_nombre character varying(180),
    rol character varying(20),
    accion character varying(50) NOT NULL,
    entidad character varying(40) NOT NULL,
    entidad_id character varying(30),
    detalle text,
    CONSTRAINT auditoria_sistema_pkey PRIMARY KEY (id_auditoria)
);

CREATE INDEX IF NOT EXISTS idx_auditoria_fecha ON public.auditoria_sistema (fecha_evento DESC);
CREATE INDEX IF NOT EXISTS idx_auditoria_accion ON public.auditoria_sistema (accion);

INSERT INTO public.auditoria_sistema (fecha_evento, usuario_dni, usuario_nombre, rol, accion, entidad, entidad_id, detalle)
SELECT
    CURRENT_TIMESTAMP - interval '2 hours',
    '40000001',
    'MARCO GARCIA ADMIN',
    'ADMIN',
    'SISTEMA_INICIALIZADO',
    'SISTEMA',
    'PRO-2026',
    'Activación de módulos Pro: Rol ADMIN, QR verificable, Mapa GPS de grifos, Control Antifraude y Presupuestos.'
WHERE NOT EXISTS (SELECT 1 FROM public.auditoria_sistema);
