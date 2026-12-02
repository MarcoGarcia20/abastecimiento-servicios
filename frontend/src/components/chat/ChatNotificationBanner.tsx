import { useEffect, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  FileText,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Mic,
  Send,
  X,
} from 'lucide-react'
import { useRealtime, type ChatMensaje } from '@/app/RealtimeContext'
import { playMessageSent } from '@/lib/soundEngine'
import { cn } from '@/lib/formatters'

const ROLE_COLORS: Record<string, string> = {
  ADMIN: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  JEFE: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  CONTADOR: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  OPERADOR: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  CHOFER: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

function renderPreview(msg: ChatMensaje) {
  switch (msg.tipoMensaje) {
    case 'AUDIO':
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-orange-600 dark:text-orange-400">
          <Mic className="h-3.5 w-3.5" />
          Nota de voz {msg.audioDuracion ? `(${Math.floor(msg.audioDuracion / 60)}:${String(msg.audioDuracion % 60).padStart(2, '0')})` : ''}
        </span>
      )
    case 'IMAGE':
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-teal-600 dark:text-teal-400">
          <ImageIcon className="h-3.5 w-3.5" />
          Foto · {msg.contenido}
        </span>
      )
    case 'FILE':
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-sky-600 dark:text-sky-400">
          <FileText className="h-3.5 w-3.5" />
          {msg.archivoNombre || msg.contenido}
        </span>
      )
    case 'LOCATION':
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-rose-600 dark:text-rose-400">
          <MapPin className="h-3.5 w-3.5" />
          {msg.ubicacionEtiqueta || 'Ubicación compartida en vivo'}
        </span>
      )
    default:
      return <span className="line-clamp-2">{msg.contenido}</span>
  }
}

export function ChatNotificationBanner() {
  const {
    incomingBanner,
    dismissIncomingBanner,
    abrirConversacionDesdeBanner,
    enviarMensajeAvanzado,
  } = useRealtime()

  const [quickReply, setQuickReply] = useState('')
  const [sending, setSending] = useState(false)
  const [hovered, setHovered] = useState(false)

  // Auto-cierre suave tras 8 segundos (pausa mientras el usuario interactúa o escribe)
  useEffect(() => {
    if (!incomingBanner || hovered || quickReply.length > 0) return
    const timer = window.setTimeout(() => {
      dismissIncomingBanner()
    }, 8000)
    return () => window.clearTimeout(timer)
  }, [incomingBanner, hovered, quickReply, dismissIncomingBanner])

  useEffect(() => {
    setQuickReply('')
  }, [incomingBanner?.idMensaje])

  const handleQuickReply = async (e: FormEvent) => {
    e.preventDefault()
    if (!incomingBanner || !quickReply.trim() || sending) return
    setSending(true)
    try {
      await enviarMensajeAvanzado({
        canal: incomingBanner.canal,
        contenido: quickReply.trim(),
        tipoMensaje: 'TEXT',
        replyToId: incomingBanner.idMensaje,
      })
      playMessageSent()
      setQuickReply('')
      dismissIncomingBanner()
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="pointer-events-none fixed right-3 top-[72px] z-[60] flex w-[calc(100vw-24px)] max-w-[385px] flex-col gap-2 sm:right-5 sm:top-[74px]">
      <AnimatePresence>
        {incomingBanner && (
          <motion.div
            key={incomingBanner.idMensaje}
            initial={{ opacity: 0, y: -24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            className="pointer-events-auto relative overflow-hidden rounded-[22px] border border-slate-200/80 bg-white/94 shadow-[0_22px_50px_-12px_rgba(15,23,42,0.28)] backdrop-blur-2xl dark:border-white/15 dark:bg-[#161922]/95"
          >
            {/* Línea superior de acento */}
            <div className="h-1 w-full bg-gradient-to-r from-orange-500 via-amber-400 to-teal-500" />

            <div className="p-3.5">
              {/* Cabecera interactiva: abrir conversación */}
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => abrirConversacionDesdeBanner(incomingBanner)}
                  className="relative shrink-0 cursor-pointer"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-xs font-extrabold text-white shadow-md shadow-orange-500/25">
                    {initials(incomingBanner.remitenteNombre)}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#161922]" />
                </button>

                <button
                  type="button"
                  onClick={() => abrirConversacionDesdeBanner(incomingBanner)}
                  className="min-w-0 flex-1 cursor-pointer text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                      {incomingBanner.remitenteNombre}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase',
                        ROLE_COLORS[incomingBanner.remitenteRol] ?? 'bg-slate-200 text-slate-600',
                      )}
                    >
                      {incomingBanner.remitenteRol}
                    </span>
                  </div>

                  <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                    <MessageCircle className="h-3 w-3 text-orange-500" />
                    <span>
                      {incomingBanner.canal.startsWith('dm:')
                        ? 'Mensaje privado · Ahora'
                        : `Canal #${incomingBanner.canal} · Ahora`}
                    </span>
                  </div>

                  <div className="mt-1.5 text-xs leading-snug text-slate-700 dark:text-slate-200">
                    {renderPreview(incomingBanner)}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={dismissIncomingBanner}
                  aria-label="Cerrar notificación"
                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Respuesta rápida en línea estilo iOS / macOS */}
              <form
                onSubmit={handleQuickReply}
                className="mt-3 flex items-center gap-1.5 border-t border-slate-200/70 pt-2.5 dark:border-white/10"
              >
                <input
                  value={quickReply}
                  onChange={(e) => setQuickReply(e.target.value)}
                  placeholder={`Responder a ${incomingBanner.remitenteNombre.split(' ')[0]}...`}
                  className="h-8 flex-1 rounded-full border border-slate-200/90 bg-slate-50/90 px-3 text-[11px] text-slate-800 outline-none transition focus:border-orange-400 focus:bg-white dark:border-white/10 dark:bg-white/6 dark:text-white dark:focus:bg-white/10"
                />
                {quickReply.trim() ? (
                  <button
                    type="submit"
                    disabled={sending}
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-sm transition hover:brightness-105 disabled:opacity-50"
                    aria-label="Enviar respuesta rápida"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => abrirConversacionDesdeBanner(incomingBanner)}
                    className="shrink-0 cursor-pointer rounded-full bg-orange-500/12 px-3 py-1.5 text-[11px] font-bold text-orange-600 transition hover:bg-orange-500/20 dark:text-orange-300"
                  >
                    Abrir
                  </button>
                )}
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
