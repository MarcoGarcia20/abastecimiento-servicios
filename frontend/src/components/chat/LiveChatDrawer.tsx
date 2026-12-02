import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  Hash,
  Lock,
  MessageCircle,
  Radio,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/app/AuthContext'
import { useRealtime, type ChatContacto, type GrupoCanal } from '@/app/RealtimeContext'
import { cn } from '@/lib/formatters'

type ChatTabMode = 'directos' | 'canales'

const CANALES_GRUPALES: Array<{ id: GrupoCanal; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'despacho', label: 'Despacho' },
  { id: 'alertas', label: 'Alertas' },
]

const QUICK_REPLIES = [
  'Listo para autorizar',
  'Confirmado en grifo',
  'Revisando presupuesto',
]

const ROLE_BADGE_COLORS: Record<string, string> = {
  ADMIN: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  JEFE: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  CONTADOR: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  OPERADOR: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  CHOFER: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

function formatHoraCorta(iso?: string | null) {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export function LiveChatDrawer() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const {
    connected,
    onlineUsers,
    contactos,
    chatOpen,
    setChatOpen,
    activeCanal,
    setActiveCanal,
    mensajesPorCanal,
    typingByCanal,
    unreadPorCanal,
    loadingHistorial,
    enviarMensaje,
    notificarEscribiendo,
    marcarCanalLeido,
  } = useRealtime()

  const [tabMode, setTabMode] = useState<ChatTabMode>('directos')
  const [selectedContact, setSelectedContact] = useState<ChatContacto | null>(null)
  const [busquedaContacto, setBusquedaContacto] = useState('')
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [localTypingPreview, setLocalTypingPreview] = useState(false)

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const stopTypingTimer = useRef<number | null>(null)
  const lastTypingSent = useRef(0)

  // Mantener sincronizado el estado online del contacto seleccionado
  const activeContact = useMemo(() => {
    if (!selectedContact) return null
    return contactos.find((c) => c.dni === selectedContact.dni) ?? selectedContact
  }, [selectedContact, contactos])

  const filteredContactos = useMemo(() => {
    const q = busquedaContacto.trim().toLowerCase()
    if (!q) return contactos
    return contactos.filter(
      (c) =>
        c.nombre.toLowerCase().includes(q) ||
        c.rol.toLowerCase().includes(q) ||
        c.dni.includes(q),
    )
  }, [contactos, busquedaContacto])

  const unreadDirectos = useMemo(
    () =>
      Object.entries(unreadPorCanal)
        .filter(([k]) => k.startsWith('dm:'))
        .reduce((acc, [, n]) => acc + n, 0),
    [unreadPorCanal],
  )

  const unreadCanales = useMemo(
    () =>
      Object.entries(unreadPorCanal)
        .filter(([k]) => !k.startsWith('dm:'))
        .reduce((acc, [, n]) => acc + n, 0),
    [unreadPorCanal],
  )

  const inConversation = tabMode === 'canales' || activeContact !== null
  const mensajes = mensajesPorCanal[activeCanal] ?? []
  const typingUsers = typingByCanal[activeCanal] ?? []

  useEffect(() => {
    if (chatOpen && inConversation && scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      })
    }
  }, [chatOpen, inConversation, mensajes.length, typingUsers.length, activeCanal])

  useEffect(() => {
    return () => {
      if (stopTypingTimer.current) window.clearTimeout(stopTypingTimer.current)
    }
  }, [])

  const openDirectChat = (contacto: ChatContacto) => {
    setSelectedContact(contacto)
    setTabMode('directos')
    setActiveCanal(contacto.canalDm)
    marcarCanalLeido(contacto.canalDm)
  }

  const switchToCanales = (canal: GrupoCanal = 'general') => {
    setTabMode('canales')
    setSelectedContact(null)
    setActiveCanal(canal)
    marcarCanalLeido(canal)
  }

  const switchToDirectosList = () => {
    setTabMode('directos')
    setSelectedContact(null)
  }

  const handleInputChange = (val: string) => {
    setTexto(val)
    const hasContent = val.trim().length > 0
    setLocalTypingPreview(hasContent)

    const now = Date.now()
    if (hasContent && now - lastTypingSent.current > 1200) {
      notificarEscribiendo(activeCanal, true)
      lastTypingSent.current = now
    }

    if (stopTypingTimer.current) window.clearTimeout(stopTypingTimer.current)
    if (!hasContent) {
      notificarEscribiendo(activeCanal, false)
      return
    }
    stopTypingTimer.current = window.setTimeout(() => {
      notificarEscribiendo(activeCanal, false)
      setLocalTypingPreview(false)
    }, 2200)
  }

  const handleSend = async (e?: FormEvent, customText?: string) => {
    e?.preventDefault()
    const payload = (customText ?? texto).trim()
    if (!payload || enviando) return

    setEnviando(true)
    try {
      if (stopTypingTimer.current) window.clearTimeout(stopTypingTimer.current)
      notificarEscribiendo(activeCanal, false)
      setLocalTypingPreview(false)
      await enviarMensaje(activeCanal, payload)
      if (!customText) setTexto('')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AnimatePresence>
      {chatOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop Glass */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setChatOpen(false)}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[2px]"
          />

          {/* Slide-Over Apple Messages Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-[430px] flex-col border-l border-slate-200/80 bg-[#FAF9F6]/98 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#111318]/98"
          >
            {/* Header Obsidian Glass */}
            <div className="energy-surface relative overflow-hidden px-5 pb-4 pt-5 text-white">
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-orange-500/25 blur-2xl" />

              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg shadow-orange-500/25">
                    <MessageCircle className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-extrabold tracking-tight text-white">
                        Chat Operativo en Vivo
                      </h2>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
                          connected
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300',
                        )}
                      >
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            connected ? 'animate-pulse bg-emerald-400' : 'bg-amber-400',
                          )}
                        />
                        {connected ? 'WebSocket activo' : 'Reconectando'}
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                      <Users className="h-3 w-3 text-orange-300" />
                      {Math.max(1, onlineUsers.length)} en línea · Mensajes 1 a 1 y canales
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Cerrar chat en vivo"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Primary Switch: Directos (1 a 1) vs Canales Grupales */}
              <div className="relative z-10 mt-3.5 grid grid-cols-2 gap-1.5 rounded-2xl bg-white/8 p-1">
                <button
                  type="button"
                  onClick={switchToDirectosList}
                  className={cn(
                    'flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all',
                    tabMode === 'directos'
                      ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white',
                  )}
                >
                  <UserRound className="h-3.5 w-3.5" />
                  Directos (1 a 1)
                  {unreadDirectos > 0 && (
                    <span className="rounded-full bg-white px-1.5 py-0.2 text-[10px] font-extrabold text-orange-600">
                      {unreadDirectos}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => switchToCanales(activeCanal.startsWith('dm:') ? 'general' : (activeCanal as GrupoCanal))}
                  className={cn(
                    'flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all',
                    tabMode === 'canales'
                      ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white',
                  )}
                >
                  <Hash className="h-3.5 w-3.5" />
                  Canales
                  {unreadCanales > 0 && (
                    <span className="rounded-full bg-white px-1.5 py-0.2 text-[10px] font-extrabold text-orange-600">
                      {unreadCanales}
                    </span>
                  )}
                </button>
              </div>

              {/* Sub-bar: Group Channel Pills (when in Canales) */}
              {tabMode === 'canales' && (
                <div className="relative z-10 mt-2.5 grid grid-cols-3 gap-1.5">
                  {CANALES_GRUPALES.map((c) => {
                    const active = activeCanal === c.id
                    const unread = unreadPorCanal[c.id] ?? 0
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => switchToCanales(c.id)}
                        className={cn(
                          'flex cursor-pointer items-center justify-center gap-1 rounded-xl border py-1 text-[11px] font-bold transition',
                          active
                            ? 'border-orange-400/50 bg-orange-500/20 text-orange-200'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10',
                        )}
                      >
                        #{c.label}
                        {unread > 0 && (
                          <span className="rounded-full bg-orange-500 px-1 text-[9px] text-white">
                            {unread}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* VISTA A: LISTA DE CONTACTOS 1 A 1 */}
            {tabMode === 'directos' && !activeContact ? (
              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="border-b border-slate-200/70 bg-white/80 p-3 dark:border-white/8 dark:bg-[#14171F]/80">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      value={busquedaContacto}
                      onChange={(e) => setBusquedaContacto(e.target.value)}
                      placeholder="Buscar compañero por nombre, rol o DNI..."
                      className="apple-input rounded-full py-2 pl-9 pr-3 text-xs"
                    />
                  </div>
                </div>

                <div className="flex-1 divide-y divide-slate-200/60 overflow-y-auto dark:divide-white/8">
                  {filteredContactos.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-14 text-center">
                      <Users className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                      <p className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Sin compañeros coincidentes
                      </p>
                    </div>
                  ) : (
                    filteredContactos.map((c) => {
                      const unread = unreadPorCanal[c.canalDm] ?? 0
                      const typingNow = (typingByCanal[c.canalDm] ?? []).length > 0
                      return (
                        <button
                          key={c.dni}
                          type="button"
                          onClick={() => openDirectChat(c)}
                          className="flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition hover:bg-orange-500/[0.05] dark:hover:bg-white/[0.04]"
                        >
                          <div className="relative shrink-0">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-slate-800 to-slate-900 text-xs font-bold text-white shadow-xs dark:from-slate-700 dark:to-slate-800">
                              {getInitials(c.nombre)}
                            </div>
                            <span
                              className={cn(
                                'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-[#FAF9F6] dark:ring-[#111318]',
                                c.enLinea
                                  ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]'
                                  : 'bg-slate-300 dark:bg-slate-600',
                              )}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                {c.nombre}
                              </span>
                              <span className="shrink-0 text-[10px] tabular-nums text-slate-400">
                                {formatHoraCorta(c.ultimaFecha)}
                              </span>
                            </div>

                            <div className="mt-0.5 flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-1.5">
                                <span
                                  className={cn(
                                    'shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase',
                                    ROLE_BADGE_COLORS[c.rol] ?? 'bg-slate-200 text-slate-600',
                                  )}
                                >
                                  {c.rol}
                                </span>
                                {typingNow ? (
                                  <span className="truncate text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                                    escribiendo...
                                  </span>
                                ) : (
                                  <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                    {c.ultimoMensaje || (c.enLinea ? 'En línea · Toca para chatear' : 'Iniciar chat privado')}
                                  </span>
                                )}
                              </div>

                              {unread > 0 && (
                                <span className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-orange-600 px-1.5 text-[10px] font-extrabold text-white">
                                  {unread}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      )
                    })
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-200/70 bg-white/80 px-4 py-2.5 text-[10px] text-slate-500 dark:border-white/8 dark:bg-[#14171F]/80 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Lock className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                    Conversaciones privadas cifradas por sesión JWT
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {contactos.length} usuarios
                  </span>
                </div>
              </div>
            ) : (
              /* VISTA B: CONVERSACIÓN ACTIVA (1 A 1 PRIVADA O CANAL GRUPAL) */
              <>
                {/* Sub-header de conversación */}
                {activeContact ? (
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 bg-white/90 px-3.5 py-2.5 dark:border-white/8 dark:bg-[#14171F]/90">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={switchToDirectosList}
                        aria-label="Volver a contactos"
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <div className="relative shrink-0">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white dark:bg-slate-700">
                          {getInitials(activeContact.nombre)}
                        </div>
                        <span
                          className={cn(
                            'absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-[#14171F]',
                            activeContact.enLinea ? 'bg-emerald-500' : 'bg-slate-300',
                          )}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {activeContact.nombre}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-orange-600 dark:text-orange-400">
                            {activeContact.rol}
                          </span>
                          <span>·</span>
                          <span>{activeContact.enLinea ? 'En línea ahora' : 'Desconectado'}</span>
                        </div>
                      </div>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-500/12 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                      <Lock className="h-2.5 w-2.5" /> Privado
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between border-b border-slate-200/70 bg-white/80 px-4 py-2 text-[10px] text-slate-500 dark:border-white/8 dark:bg-[#14171F]/80 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                      Canal protegido · Anti-XSS y JWT verificado
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-orange-600 dark:text-orange-400">
                      <Radio className="h-3 w-3" />
                      #{activeCanal}
                    </span>
                  </div>
                )}

                {/* Messages Timeline */}
                <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                  {loadingHistorial && mensajes.length === 0 ? (
                    <div className="space-y-3 py-6">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className={cn(
                            'h-14 w-3/4 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70',
                            n === 2 && 'ml-auto',
                          )}
                        />
                      ))}
                    </div>
                  ) : mensajes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-14 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                        <Sparkles className="h-6 w-6" />
                      </div>
                      <p className="mt-3 text-sm font-bold text-slate-800 dark:text-white">
                        {activeContact
                          ? `Chat privado con ${activeContact.nombre.split(' ')[0]}`
                          : `Sin mensajes en #${activeCanal}`}
                      </p>
                      <p className="mt-1 max-w-[250px] text-xs text-slate-500 dark:text-slate-400">
                        {activeContact
                          ? 'Solo ustedes dos pueden ver esta conversación en tiempo real. Menciona vales con #código.'
                          : 'Escribe el primer mensaje para coordinar en tiempo real con el equipo.'}
                      </p>
                    </div>
                  ) : (
                    mensajes.map((msg) => {
                      const isMine = msg.remitenteDni === user?.dni
                      return (
                        <motion.div
                          key={msg.idMensaje}
                          initial={{ opacity: 0, y: 8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          className={cn('flex gap-2.5', isMine ? 'justify-end' : 'justify-start')}
                        >
                          {!isMine && (
                            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white dark:bg-slate-700">
                              {getInitials(msg.remitenteNombre)}
                            </div>
                          )}

                          <div className={cn('max-w-[80%]', isMine ? 'items-end' : 'items-start')}>
                            {!isMine && !activeContact && (
                              <div className="mb-1 flex flex-wrap items-center gap-1.5 px-1">
                                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                  {msg.remitenteNombre}
                                </span>
                                <span
                                  className={cn(
                                    'rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase',
                                    ROLE_BADGE_COLORS[msg.remitenteRol] ??
                                      'bg-slate-200 text-slate-600',
                                  )}
                                >
                                  {msg.remitenteRol}
                                </span>
                              </div>
                            )}

                            <div
                              className={cn(
                                'rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-2xs',
                                isMine
                                  ? 'rounded-br-md bg-gradient-to-br from-orange-500 to-orange-600 text-white'
                                  : 'rounded-bl-md border border-slate-200/80 bg-white text-slate-800 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-100',
                              )}
                            >
                              <p className="whitespace-pre-wrap break-words">{msg.contenido}</p>

                              {msg.codigoValeRef && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setChatOpen(false)
                                    navigate(`/verificar/${msg.codigoValeRef}`)
                                  }}
                                  className={cn(
                                    'mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold transition',
                                    isMine
                                      ? 'bg-white/20 text-white hover:bg-white/30'
                                      : 'bg-orange-500/12 text-orange-700 hover:bg-orange-500/20 dark:text-orange-300',
                                  )}
                                >
                                  <Ticket className="h-3.5 w-3.5" />
                                  Ver vale #{msg.codigoValeRef}
                                </button>
                              )}
                            </div>

                            <div
                              className={cn(
                                'mt-1 px-1 text-[10px] tabular-nums text-slate-400',
                                isMine ? 'text-right' : 'text-left',
                              )}
                            >
                              {formatHoraCorta(msg.fechaEnvio)}
                              {isMine && ' · Enviado'}
                            </div>
                          </div>
                        </motion.div>
                      )
                    })
                  )}

                  {/* Animated 3-Dots Typing Indicator */}
                  <AnimatePresence>
                    {typingUsers.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.96 }}
                        className="flex items-center gap-2.5"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500/15 text-[10px] font-bold text-orange-600 dark:text-orange-400">
                          {getInitials(typingUsers[0].nombre)}
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200/80 bg-white px-3.5 py-2 shadow-2xs dark:border-white/10 dark:bg-[#1C202B]">
                          <div className="flex items-center gap-1" aria-label="Escribiendo">
                            {[0, 1, 2].map((dot) => (
                              <motion.span
                                key={dot}
                                animate={{ y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
                                transition={{
                                  duration: 0.85,
                                  repeat: Infinity,
                                  delay: dot * 0.16,
                                  ease: 'easeInOut',
                                }}
                                className="h-1.5 w-1.5 rounded-full bg-orange-500"
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {typingUsers.length === 1
                              ? `${typingUsers[0].nombre.split(' ')[0]} está escribiendo...`
                              : `${typingUsers.length} personas escribiendo...`}
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Quick Reply Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto border-t border-slate-200/60 bg-white/70 px-4 py-2 dark:border-white/8 dark:bg-[#14171F]/70">
                  {QUICK_REPLIES.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void handleSend(undefined, chip)}
                      className="shrink-0 cursor-pointer rounded-full border border-slate-200/90 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-orange-400 hover:text-orange-600 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-300 dark:hover:border-orange-400/60 dark:hover:text-orange-400"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Composer */}
                <form
                  onSubmit={handleSend}
                  className="border-t border-slate-200/80 bg-white p-3.5 dark:border-white/10 dark:bg-[#14171F]"
                >
                  {localTypingPreview && (
                    <div className="mb-1.5 flex items-center gap-1.5 px-1 text-[10px] font-medium text-orange-600 dark:text-orange-400">
                      <span className="inline-flex gap-0.5">
                        {[0, 1, 2].map((dot) => (
                          <motion.span
                            key={dot}
                            animate={{ opacity: [0.3, 1, 0.3] }}
                            transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15 }}
                            className="h-1 w-1 rounded-full bg-orange-500"
                          />
                        ))}
                      </span>
                      {activeContact
                        ? `Transmitiendo escritura en vivo a ${activeContact.nombre.split(' ')[0]}...`
                        : 'Transmitiendo estado de escritura en vivo al equipo...'}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      value={texto}
                      onChange={(e) => handleInputChange(e.target.value)}
                      maxLength={750}
                      placeholder={
                        activeContact
                          ? `Mensaje privado a ${activeContact.nombre.split(' ')[0]}...`
                          : `Mensaje en #${activeCanal} (ej. Revisar #2026110025)...`
                      }
                      className="apple-input flex-1 rounded-full px-4 py-2.5 text-xs"
                    />
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.93 }}
                      disabled={!texto.trim() || enviando}
                      aria-label="Enviar mensaje"
                      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/25 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Send className="h-4 w-4" />
                    </motion.button>
                  </div>
                </form>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
