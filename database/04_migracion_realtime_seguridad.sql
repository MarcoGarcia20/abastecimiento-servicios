-- =====================================================================
-- LOGÍSTICA360 — MIGRACIÓN REALTIME CHAT & SEGURIDAD (IDEMPOTENTE)
-- Crea la tabla chat_mensajes para el chat operativo en vivo con
-- historial persistente, canales y referencias a códigos de vale.
-- =====================================================================

CREATE TABLE IF NOT EXISTS chat_mensajes (
    id_mensaje      BIGSERIAL PRIMARY KEY,
    canal           VARCHAR(30)  NOT NULL DEFAULT 'general',
    remitente_dni   VARCHAR(8)   NOT NULL,
    remitente_nombre VARCHAR(120) NOT NULL,
    remitente_rol   VARCHAR(20)  NOT NULL,
    contenido       VARCHAR(800) NOT NULL,
    codigo_vale_ref VARCHAR(15),
    fecha_envio     TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_mensajes_canal_fecha
    ON chat_mensajes (canal, fecha_envio DESC);

-- Mensaje inicial de bienvenida del sistema si el canal está vacío
INSERT INTO chat_mensajes (canal, remitente_dni, remitente_nombre, remitente_rol, contenido, codigo_vale_ref)
SELECT
    'general',
    '40000001',
    'MARCO GARCIA ADMIN',
    'ADMIN',
    'Bienvenidos al Chat Operativo en Vivo de Logística360. Aquí pueden coordinar autorizaciones, despachos en grifos y alertas en tiempo real. Pueden mencionar cualquier vale escribiendo # seguido del código.',
    NULL
WHERE NOT EXISTS (SELECT 1 FROM chat_mensajes WHERE canal = 'general');
