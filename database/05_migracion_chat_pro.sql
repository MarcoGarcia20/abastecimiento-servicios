-- =====================================================================
-- LOGÍSTICA360 — MIGRACIÓN 05: CHAT PRO (CITAR, ELIMINAR, ARCHIVOS,
-- NOTAS DE VOZ, UBICACIÓN GPS EN VIVO Y REACCIONES) — IDEMPOTENTE
-- =====================================================================

ALTER TABLE chat_mensajes
    ADD COLUMN IF NOT EXISTS tipo_mensaje      VARCHAR(20)  NOT NULL DEFAULT 'TEXT',
    ADD COLUMN IF NOT EXISTS archivo_nombre    VARCHAR(180),
    ADD COLUMN IF NOT EXISTS archivo_mime      VARCHAR(80),
    ADD COLUMN IF NOT EXISTS archivo_data      TEXT,
    ADD COLUMN IF NOT EXISTS audio_duracion    INTEGER,
    ADD COLUMN IF NOT EXISTS latitud           NUMERIC(10,7),
    ADD COLUMN IF NOT EXISTS longitud          NUMERIC(10,7),
    ADD COLUMN IF NOT EXISTS ubicacion_etiqueta VARCHAR(180),
    ADD COLUMN IF NOT EXISTS reply_to_id       BIGINT,
    ADD COLUMN IF NOT EXISTS reply_to_nombre   VARCHAR(120),
    ADD COLUMN IF NOT EXISTS reply_to_preview  VARCHAR(240),
    ADD COLUMN IF NOT EXISTS eliminado_todos   BOOLEAN      NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS oculto_para_dnis  VARCHAR(400) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS reacciones        VARCHAR(500) NOT NULL DEFAULT '';
