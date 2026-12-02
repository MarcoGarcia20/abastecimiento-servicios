-- =====================================================================
-- SISTEMA LOGISTICA360 - REPARACION INTEGRAL UTF-8 / MOJIBAKE
-- Archivo: database/06_reparar_utf8_mojibake.sql
-- Seguro, idempotente y no destructivo: corrige textos con tildes,
-- enes y simbolos danados en TODAS las tablas y columnas de texto.
-- Escrito en ASCII puro (usando chr()) para funcionar incluso si
-- psql se ejecuta desde Windows PowerShell sin PGCLIENTENCODING=UTF8.
-- =====================================================================
SET client_encoding = 'UTF8';

BEGIN;

-- 1. Reparacion automatica en TODAS las columnas de texto del esquema public
DO $$
DECLARE
    r RECORD;
    sql_upd TEXT;
    rows_fixed INT;
    total_fixed INT := 0;
BEGIN
    FOR r IN
        SELECT table_name, column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND data_type IN ('character varying', 'text', 'character')
        ORDER BY table_name, ordinal_position
    LOOP
        -- Reemplaza secuencias mojibake UTF-8 interpretadas como Latin-1/Windows-1252
        sql_upd := format($f$
            UPDATE public.%1$I
            SET %2$I =
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                replace(
                    %2$I,
                    chr(195) || chr(161), chr(225)), -- a aguda
                    chr(195) || chr(169), chr(233)), -- e aguda
                    chr(195) || chr(173), chr(237)), -- i aguda
                    chr(195) || chr(179), chr(243)), -- o aguda
                    chr(195) || chr(186), chr(250)), -- u aguda
                    chr(195) || chr(177), chr(241)), -- n tilde
                    chr(195) || chr(188), chr(252)), -- u dieresis
                    chr(195) || chr(129), chr(193)), -- A aguda (C3 81)
                    chr(195) || chr(137), chr(201)), -- E aguda (C3 89)
                    chr(195) || chr(141), chr(205)), -- I aguda (C3 8D)
                    chr(195) || chr(147), chr(211)), -- O aguda (C3 93)
                    chr(195) || chr(154), chr(218)), -- U aguda (C3 9A)
                    chr(195) || chr(145), chr(209)), -- N tilde (C3 91)
                    chr(195) || chr(8240), chr(201)), -- E aguda Win-1252 (C3 89 -> 0x89 permille)
                    chr(195) || chr(8220), chr(211)), -- O aguda Win-1252 (C3 93 -> 0x93 ldquo)
                    chr(195) || chr(353),  chr(218)), -- U aguda Win-1252 (C3 9A -> 0x9A scaron)
                    chr(195) || chr(8216), chr(209)), -- N tilde Win-1252 (C3 91 -> 0x91 lsquo)
                    chr(195) || chr(32),   chr(193)), -- A aguda con 0x81->espacio (ej. Jefe de A rea)
                    chr(194) || chr(176),  chr(176)), -- grado
                    chr(194) || chr(183),  chr(183)), -- punto medio
                    chr(194) || chr(161),  chr(161)), -- exclamacion apertura
                    chr(194) || chr(191),  chr(191)), -- interrogacion apertura
                    chr(226) || chr(8364) || chr(8221), chr(8212)), -- em-dash
                    chr(226) || chr(8364) || chr(8220), chr(8211))  -- en-dash
            WHERE %2$I IS NOT NULL
              AND (
                    position(chr(195) in %2$I) > 0
                 OR position(chr(194) in %2$I) > 0
                 OR position(chr(226) || chr(8364) in %2$I) > 0
              )
        $f$, r.table_name, r.column_name);

        EXECUTE sql_upd;
        GET DIAGNOSTICS rows_fixed = ROW_COUNT;
        IF rows_fixed > 0 THEN
            total_fixed := total_fixed + rows_fixed;
            RAISE NOTICE 'Reparado %.%: % filas actualizadas', r.table_name, r.column_name, rows_fixed;
        END IF;
    END LOOP;

    RAISE NOTICE 'Total de celdas reparadas automaticamente: %', total_fixed;
END $$;

-- 2. Normalizacion explicita de catalogos clave (por si Windows-1252 convirtio algun caracter en '?' o control char)
UPDATE public.cargo
SET nombre = 'Jefe de ' || chr(193) || 'rea / Supervisor Autorizador'
WHERE cod_cargo = 'JEFE';

UPDATE public.cargo
SET nombre = 'Operador de Atenci' || chr(243) || 'n y Despacho'
WHERE cod_cargo = 'OPERADOR';

UPDATE public.cargo
SET nombre = 'Analista de Contabilidad y Liquidaci' || chr(243) || 'n'
WHERE cod_cargo = 'CONTADOR';

UPDATE public.proveedor
SET direccion = 'Av. S' || chr(225) || 'nchez Cerro 1420, Piura'
WHERE cod_proveedor = '20100032458';

UPDATE public.proveedor
SET direccion = 'Av. Jos' || chr(233) || ' de Lama 1150, Sullana'
WHERE cod_proveedor = '20172425632';

UPDATE public.proveedor
SET direccion = 'Av. Bolognesi 420, Talara-Pari' || chr(241) || 'as'
WHERE cod_proveedor = '20526184210';

UPDATE public.proveedor
SET direccion = 'Av. Bay' || chr(243) || 'var Km 2, Sechura'
WHERE cod_proveedor = '20526477129';

UPDATE public.logis_contrato_vale
SET observacion = 'Contrato suministro supervisi' || chr(243) || 'n pozos - Grifos Mori'
WHERE cod_contrato = 'CTR-202603';

UPDATE public.logis_contrato_vale
SET observacion = 'Contrato zonal Talara-Pari' || chr(241) || 'as'
WHERE cod_contrato = 'CTR-202605';

-- Corregir cualquier "Pari?as" residual en vales o contratos
UPDATE public.logis_vales
SET observacion = replace(observacion, 'Pari?as', 'Pari' || chr(241) || 'as')
WHERE observacion LIKE '%Pari?as%';

COMMIT;

-- 3. Verificacion final
SELECT cod_cargo, nombre FROM public.cargo ORDER BY cod_cargo;
SELECT cod_proveedor, direccion FROM public.proveedor WHERE direccion IS NOT NULL ORDER BY cod_proveedor;
