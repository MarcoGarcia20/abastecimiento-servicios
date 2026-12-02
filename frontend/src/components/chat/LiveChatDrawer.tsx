import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  Ban,
  CheckCheck,
  CornerUpLeft,
  Download,
  ExternalLink,
  FileText,
  Hash,
  Image as ImageIcon,
  Lock,
  MapPin,
  MessageCircle,
  Mic,
  Paperclip,
  Radio,
  Search,
  Send,
  Smile,
  Sparkles,
  Square,
  Ticket,
  Trash2,
  UserRound,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import {
  useRealtime,
  type ChatContacto,
  type ChatMensaje,
  type GrupoCanal,
} from '@/app/RealtimeContext'
import { AudioMessagePlayer } from './AudioMessagePlayer'
import { isSoundMuted, setSoundMuted } from '@/lib/soundEngine'
import { cn } from '@/lib/formatters'

type ChatTabMode = 'directos' | 'canales'

const CANALES_GRUPALES: Array<{ id: GrupoCanal; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'despacho', label: 'Despacho' },
  { id: 'alertas', label: 'Alertas' },
]

const REACTION_EMOJIS = ['👍', '❤️', '😂', '🔥', '✅', '😮']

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

function formatDiaEtiqueta(iso: string) {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    const hoy = new Date()
    const ayer = new Date()
    ayer.setDate(hoy.getDate() - 1)
    if (d.toDateString() === hoy.toDateString()) return 'Hoy'
    if (d.toDateString() === ayer.toDateString()) return 'Ayer'
    return d.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })
  } catch {
    return ''
  }
}

function parseReacciones(raw?: string): Array<{ emoji: string; dnis: string[] }> {
  if (!raw) return []
  return raw
    .split('|')
    .map((group) => {
      const idx = group.indexOf(':')
      if (idx <= 0) return null
      const emoji = group.slice(0, idx)
      const dnis = group
        .slice(idx + 1)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      return dnis.length > 0 ? { emoji, dnis } : null
    })
    .filter((item): item is { emoji: string; dnis: string[] } => item !== null)
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Imagen no válida'))
      img.onload = () => {
        const maxDim = 1100
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(String(reader.result))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.8))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Error leyendo archivo'))
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(file)
  })
}

export function LiveChatDrawer() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { notify } = useToast()
  const {
    connected,
    onlineUsers,
    contactos,
    chatOpen,
    setChatOpen,
    activeCanal,
    setActiveCanal,
    pendingOpenContactDni,
    clearPendingOpenContact,
    mensajesPorCanal,
    typingByCanal,
    unreadPorCanal,
    loadingHistorial,
    enviarMensajeAvanzado,
    eliminarMensaje,
    alternarReaccion,
    notificarEscribiendo,
    marcarCanalLeido,
  } = useRealtime()

  const [tabMode, setTabMode] = useState<ChatTabMode>('directos')
  const [selectedContact, setSelectedContact] = useState<ChatContacto | null>(null)
  const [busquedaContacto, setBusquedaContacto] = useState('')
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted())

  // Pro Chat UI states
  const [replyingTo, setReplyingTo] = useState<ChatMensaje | null>(null)
  const [attachMenuOpen, setAttachMenuOpen] = useState(false)
  const [activeActionMsgId, setActiveActionMsgId] = useState<number | null>(null)
  const [emojiMenuMsgId, setEmojiMenuMsgId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ChatMensaje | null>(null)
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null)
  const [highlightedMsgId, setHighlightedMsgId] = useState<number | null>(null)
  const [sendingLocation, setSendingLocation] = useState(false)

  // Voice Note Recorder states
  const [recording, setRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const recordTimerRef = useRef<number | null>(null)
  const recordStartRef = useRef<number>(0)
  const cancelRecordingRef = useRef(false)

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const imageInputRef = useRef<HTMLInputElement | null>(null)
  const docInputRef = useRef<HTMLInputElement | null>(null)
  const stopTypingTimer = useRef<number | null>(null)
  const lastTypingSent = useRef(0)

  // Abrir contacto directo automáticamente si el usuario hizo clic en el banner de notificación
  useEffect(() => {
    if (!pendingOpenContactDni || !chatOpen) return
    const found = contactos.find((c) => c.dni === pendingOpenContactDni)
    if (found) {
      setSelectedContact(found)
      setTabMode('directos')
      setActiveCanal(found.canalDm)
      marcarCanalLeido(found.canalDm)
      clearPendingOpenContact()
    }
  }, [pendingOpenContactDni, chatOpen, contactos, setActiveCanal, marcarCanalLeido, clearPendingOpenContact])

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
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current)
    }
  }, [])

  // Cerrar modales / menús / chat con tecla Escape
  useEffect(() => {
    if (!chatOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (lightboxImage) setLightboxImage(null)
      else if (deleteTarget) setDeleteTarget(null)
      else if (attachMenuOpen) setAttachMenuOpen(false)
      else if (emojiMenuMsgId !== null) setEmojiMenuMsgId(null)
      else if (activeActionMsgId !== null) setActiveActionMsgId(null)
      else setChatOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [chatOpen, lightboxImage, deleteTarget, attachMenuOpen, emojiMenuMsgId, activeActionMsgId, setChatOpen])

  const toggleSound = () => {
    const next = !muted
    setMuted(next)
    setSoundMuted(next)
  }

  const openDirectChat = (contacto: ChatContacto) => {
    setSelectedContact(contacto)
    setTabMode('directos')
    setActiveCanal(contacto.canalDm)
    marcarCanalLeido(contacto.canalDm)
    setReplyingTo(null)
    setAttachMenuOpen(false)
    setEmojiMenuMsgId(null)
  }

  const switchToCanales = (canal: GrupoCanal = 'general') => {
    setTabMode('canales')
    setSelectedContact(null)
    setActiveCanal(canal)
    marcarCanalLeido(canal)
    setReplyingTo(null)
    setAttachMenuOpen(false)
    setEmojiMenuMsgId(null)
  }

  const switchToDirectosList = () => {
    setTabMode('directos')
    setSelectedContact(null)
    setReplyingTo(null)
    setAttachMenuOpen(false)
  }

  const scrollToOriginalMessage = (id: number) => {
    const el = document.getElementById(`chat-msg-${id}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      setHighlightedMsgId(id)
      window.setTimeout(() => setHighlightedMsgId(null), 1600)
    }
  }

  const handleInputChange = (val: string) => {
    setTexto(val)
    const hasContent = val.trim().length > 0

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
    }, 2200)
  }

  const handleSendText = async (e?: FormEvent) => {
    e?.preventDefault()
    const payload = texto.trim()
    if (!payload || enviando) return

    setEnviando(true)
    try {
      if (stopTypingTimer.current) window.clearTimeout(stopTypingTimer.current)
      notificarEscribiendo(activeCanal, false)
      await enviarMensajeAvanzado({
        canal: activeCanal,
        contenido: payload,
        tipoMensaje: 'TEXT',
        replyToId: replyingTo?.idMensaje ?? null,
      })
      setTexto('')
      setReplyingTo(null)
    } catch (err) {
      notify('No se pudo enviar el mensaje', 'error', err instanceof Error ? err.message : undefined)
    } finally {
      setEnviando(false)
    }
  }

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    setAttachMenuOpen(false)
    if (!file) return

    setEnviando(true)
    try {
      const dataUrl = await compressImageToDataUrl(file)
      await enviarMensajeAvanzado({
        canal: activeCanal,
        contenido: texto.trim() || file.name,
        tipoMensaje: 'IMAGE',
        archivoNombre: file.name,
        archivoMime: 'image/jpeg',
        archivoData: dataUrl,
        replyToId: replyingTo?.idMensaje ?? null,
      })
      setTexto('')
      setReplyingTo(null)
    } catch (err) {
      notify('Error adjuntando imagen', 'error', err instanceof Error ? err.message : undefined)
    } finally {
      setEnviando(false)
    }
  }

  const handleDocPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    setAttachMenuOpen(false)
    if (!file) return

    if (file.size > 1_500_000) {
      notify('Archivo demasiado grande', 'error', 'El límite máximo para adjuntos del chat es 1.5 MB.')
      return
    }

    setEnviando(true)
    try {
      const dataUrl = await fileToDataUrl(file)
      await enviarMensajeAvanzado({
        canal: activeCanal,
        contenido: texto.trim() || file.name,
        tipoMensaje: 'FILE',
        archivoNombre: file.name,
        archivoMime: file.type || 'application/octet-stream',
        archivoData: dataUrl,
        replyToId: replyingTo?.idMensaje ?? null,
      })
      setTexto('')
      setReplyingTo(null)
    } catch (err) {
      notify('Archivo no permitido', 'error', err instanceof Error ? err.message : undefined)
    } finally {
      setEnviando(false)
    }
  }

  const handleShareLocation = () => {
    setAttachMenuOpen(false)
    if (sendingLocation) return
    setSendingLocation(true)

    const sendCoords = async (lat: number, lng: number, label: string) => {
      try {
        await enviarMensajeAvanzado({
          canal: activeCanal,
          contenido: label,
          tipoMensaje: 'LOCATION',
          latitud: Number(lat.toFixed(6)),
          longitud: Number(lng.toFixed(6)),
          ubicacionEtiqueta: label,
          replyToId: replyingTo?.idMensaje ?? null,
        })
        setReplyingTo(null)
      } catch (err) {
        notify('Error compartiendo ubicación', 'error', err instanceof Error ? err.message : undefined)
      } finally {
        setSendingLocation(false)
      }
    }

    if (!navigator.geolocation) {
      void sendCoords(-5.19449, -80.63282, 'Ubicación operativa · Piura Centro')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void sendCoords(
          pos.coords.latitude,
          pos.coords.longitude,
          'Ubicación GPS en tiempo real',
        )
      },
      () => {
        void sendCoords(-5.19449, -80.63282, 'Referencia GPS · Piura Centro')
      },
      { enableHighAccuracy: true, timeout: 6000 },
    )
  }

  const startVoiceRecording = async () => {
    setAttachMenuOpen(false)
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      notify('Micrófono no disponible', 'error', 'Tu navegador no soporta grabación de notas de voz.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : ''

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      audioChunksRef.current = []
      cancelRecordingRef.current = false
      recordStartRef.current = Date.now()
      setRecordSeconds(0)
      setRecording(true)

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current)
          recordTimerRef.current = null
        }
        setRecording(false)

        if (cancelRecordingRef.current || audioChunksRef.current.length === 0) {
          return
        }

        const durSec = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000))
        const finalMime = recorder.mimeType || 'audio/webm'
        const blob = new Blob(audioChunksRef.current, { type: finalMime })

        setEnviando(true)
        try {
          const reader = new FileReader()
          const dataUrl: string = await new Promise((resolve, reject) => {
            reader.onerror = () => reject(new Error('No se pudo procesar el audio'))
            reader.onload = () => resolve(String(reader.result))
            reader.readAsDataURL(blob)
          })
          await enviarMensajeAvanzado({
            canal: activeCanal,
            contenido: `Nota de voz (${Math.floor(durSec / 60)}:${String(durSec % 60).padStart(2, '0')})`,
            tipoMensaje: 'AUDIO',
            archivoNombre: `nota-voz-${Date.now()}.webm`,
            archivoMime: finalMime.split(';')[0],
            archivoData: dataUrl,
            audioDuracion: durSec,
            replyToId: replyingTo?.idMensaje ?? null,
          })
          setReplyingTo(null)
        } catch (err) {
          notify('No se pudo enviar la nota de voz', 'error', err instanceof Error ? err.message : undefined)
        } finally {
          setEnviando(false)
        }
      }

      recorder.start()
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1)
      }, 1000)
    } catch {
      notify(
        'Permiso de micrófono requerido',
        'error',
        'Permite el acceso al micrófono en tu navegador para grabar notas de voz.',
      )
    }
  }

  const stopVoiceRecording = (cancel: boolean) => {
    cancelRecordingRef.current = cancel
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    } else {
      setRecording(false)
    }
  }

  const confirmDelete = async (modo: 'PARA_MI' | 'PARA_TODOS') => {
    if (!deleteTarget) return
    try {
      await eliminarMensaje(deleteTarget.idMensaje, deleteTarget.canal, modo)
      setDeleteTarget(null)
    } catch (err) {
      notify('No se pudo eliminar', 'error', err instanceof Error ? err.message : undefined)
    }
  }

  const canDeleteForEveryone = (msg: ChatMensaje) => {
    if (msg.eliminadoTodos) return false
    return msg.remitenteDni === user?.dni || user?.codCargo === 'ADMIN'
  }

  return (
    <AnimatePresence>
      {chatOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setChatOpen(false)}
            className="fixed inset-0 bg-slate-950/38 backdrop-blur-[2px]"
          />

          {/* Slide-Over Apple / WhatsApp Pro Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-[445px] flex-col border-l border-slate-200/80 bg-[#F5F3EE] shadow-2xl dark:border-white/10 dark:bg-[#0F1218]"
          >
            {/* Inputs de archivos ocultos */}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={handleImagePick}
            />
            <input
              ref={docInputRef}
              type="file"
              accept=".pdf,.xlsx,.xls,.doc,.docx,.txt,application/pdf,text/plain"
              className="hidden"
              onChange={handleDocPick}
            />

            {/* Header Obsidian Glass */}
            <div className="energy-surface relative overflow-hidden px-5 pb-4 pt-4 text-white">
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-orange-500/25 blur-2xl" />

              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg shadow-orange-500/25">
                    <MessageCircle className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-extrabold tracking-tight text-white">
                        Mensajes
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
                        {connected ? 'En línea' : 'Reconectando'}
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                      <Users className="h-3 w-3 text-orange-300" />
                      {Math.max(1, onlineUsers.length)} en línea
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleSound}
                    title={muted ? 'Activar sonidos' : 'Silenciar sonidos'}
                    aria-label={muted ? 'Activar sonidos' : 'Silenciar sonidos'}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white"
                  >
                    {muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatOpen(false)}
                    aria-label="Cerrar chat en vivo"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Switch: Directos (1 a 1) vs Canales */}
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
                    <span className="rounded-full bg-white px-1.5 text-[10px] font-extrabold text-orange-600">
                      {unreadDirectos}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    switchToCanales(
                      activeCanal.startsWith('dm:') ? 'general' : (activeCanal as GrupoCanal),
                    )
                  }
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
                    <span className="rounded-full bg-white px-1.5 text-[10px] font-extrabold text-orange-600">
                      {unreadCanales}
                    </span>
                  )}
                </button>
              </div>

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
              <div className="flex flex-1 flex-col overflow-hidden bg-white dark:bg-[#111318]">
                <div className="border-b border-slate-200/70 p-3 dark:border-white/8">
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
                            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-slate-800 to-slate-950 text-xs font-bold text-white shadow-xs dark:from-slate-700 dark:to-slate-800">
                              {getInitials(c.nombre)}
                            </div>
                            <span
                              className={cn(
                                'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white dark:ring-[#111318]',
                                c.enLinea
                                  ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)]'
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
                                    {c.ultimoMensaje ||
                                      (c.enLinea ? 'En línea · Toca para chatear' : 'Iniciar chat privado')}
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

                <div className="flex items-center justify-between border-t border-slate-200/70 bg-slate-50/80 px-4 py-2.5 text-[10px] text-slate-500 dark:border-white/8 dark:bg-[#14171F] dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Lock className="h-3 w-3 text-teal-600 dark:text-teal-400" />
                    Mensajes privados
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {contactos.length} contactos
                  </span>
                </div>
              </div>
            ) : (
              /* VISTA B: CONVERSACIÓN ACTIVA ESTILO WHATSAPP / APPLE */
              <>
                {/* Sub-header de conversación */}
                {activeContact ? (
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white/95 px-3.5 py-2.5 backdrop-blur-md dark:border-white/8 dark:bg-[#151822]/95">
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
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white dark:bg-slate-700">
                          {getInitials(activeContact.nombre)}
                        </div>
                        <span
                          className={cn(
                            'absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-[#151822]',
                            activeContact.enLinea ? 'bg-emerald-500' : 'bg-slate-300',
                          )}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                          {activeContact.nombre}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                          <span className="font-bold text-orange-600 dark:text-orange-400">
                            {activeContact.rol}
                          </span>
                          <span>·</span>
                          <span className={activeContact.enLinea ? 'font-semibold text-emerald-600 dark:text-emerald-400' : ''}>
                            {typingUsers.length > 0
                              ? 'escribiendo...'
                              : activeContact.enLinea
                                ? 'En línea ahora'
                                : 'Desconectado'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-500/12 px-2.5 py-1 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                      <Lock className="h-2.5 w-2.5" /> Privado
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 py-2 text-[11px] text-slate-500 dark:border-white/8 dark:bg-[#151822]/95 dark:text-slate-400">
                    <span className="font-medium">Chat grupal del equipo</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-orange-600 dark:text-orange-400">
                      <Radio className="h-3 w-3" />
                      #{activeCanal}
                    </span>
                  </div>
                )}

                {/* Wallpaper sutil estilo mensajería premium */}
                <div
                  ref={scrollRef}
                  onClick={() => {
                    setAttachMenuOpen(false)
                    setEmojiMenuMsgId(null)
                    setActiveActionMsgId(null)
                  }}
                  style={{
                    backgroundImage:
                      'radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                  }}
                  className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-4"
                >
                  {loadingHistorial && mensajes.length === 0 ? (
                    <div className="space-y-3 py-6">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className={cn(
                            'h-14 w-3/4 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/70',
                            n === 2 && 'ml-auto',
                          )}
                        />
                      ))}
                    </div>
                  ) : mensajes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-14 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/12 text-orange-600 dark:text-orange-400">
                        <Sparkles className="h-6 w-6" />
                      </div>
                      <p className="mt-3 text-sm font-bold text-slate-800 dark:text-white">
                        {activeContact
                          ? `Chat privado con ${activeContact.nombre.split(' ')[0]}`
                          : `Sin mensajes en #${activeCanal}`}
                      </p>
                      <p className="mt-1 max-w-[260px] text-xs text-slate-500 dark:text-slate-400">
                        Envía texto, notas de voz, fotos, documentos o tu ubicación GPS en tiempo real.
                      </p>
                    </div>
                  ) : (
                    mensajes.map((msg, index) => {
                      const isMine = msg.remitenteDni === user?.dni
                      const prev = index > 0 ? mensajes[index - 1] : null
                      const dayLabel = formatDiaEtiqueta(msg.fechaEnvio)
                      const prevDayLabel = prev ? formatDiaEtiqueta(prev.fechaEnvio) : null
                      const showDayDivider = dayLabel && dayLabel !== prevDayLabel
                      const reactions = parseReacciones(msg.reacciones)
                      const isDeleted = Boolean(msg.eliminadoTodos)
                      const isHighlighted = highlightedMsgId === msg.idMensaje

                      return (
                        <div key={msg.idMensaje} id={`chat-msg-${msg.idMensaje}`}>
                          {showDayDivider && (
                            <div className="my-3 flex justify-center">
                              <span className="rounded-full border border-slate-200/80 bg-white/90 px-3 py-0.5 text-[10px] font-bold text-slate-500 shadow-2xs backdrop-blur-sm dark:border-white/10 dark:bg-[#1C202B]/90 dark:text-slate-400">
                                {dayLabel}
                              </span>
                            </div>
                          )}

                          <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                            className={cn(
                              'group relative flex gap-2',
                              isMine ? 'justify-end' : 'justify-start',
                            )}
                          >
                            {!isMine && (
                              <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[9px] font-bold text-white dark:bg-slate-700">
                                {getInitials(msg.remitenteNombre)}
                              </div>
                            )}

                            <div className={cn('relative max-w-[82%]', isMine ? 'items-end' : 'items-start')}>
                              {/* Nombre y rol en canales grupales */}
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

                              {/* Barra flotante de acciones (hover en PC, toque en celular; en eliminados solo muestra papelera) */}
                              <div
                                className={cn(
                                  'absolute -top-3.5 z-20 flex items-center gap-0.5 rounded-full border border-slate-200/90 bg-white/95 p-0.5 shadow-md backdrop-blur-md transition-opacity dark:border-white/15 dark:bg-[#1C202B]/95',
                                  isMine ? 'right-1' : 'left-1',
                                  activeActionMsgId === msg.idMensaje || emojiMenuMsgId === msg.idMensaje
                                    ? 'opacity-100'
                                    : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100',
                                )}
                              >
                                {!isDeleted && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setReplyingTo(msg)
                                        setActiveActionMsgId(null)
                                        inputRef.current?.focus()
                                      }}
                                      title="Responder"
                                      aria-label="Responder citando"
                                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-orange-500/12 hover:text-orange-600 dark:text-slate-300"
                                    >
                                      <CornerUpLeft className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setEmojiMenuMsgId((cur) =>
                                          cur === msg.idMensaje ? null : msg.idMensaje,
                                        )
                                      }}
                                      title="Reaccionar"
                                      aria-label="Reaccionar"
                                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-orange-500/12 hover:text-orange-600 dark:text-slate-300"
                                    >
                                      <Smile className="h-3 w-3" />
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setActiveActionMsgId(null)
                                    setDeleteTarget(msg)
                                  }}
                                  title="Eliminar"
                                  aria-label="Eliminar mensaje"
                                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-600 dark:text-slate-300"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>

                              {/* Selector rápido de reacciones */}
                              <AnimatePresence>
                                {emojiMenuMsgId === msg.idMensaje && (
                                  <motion.div
                                    initial={{ opacity: 0, scale: 0.9, y: 4 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9, y: 4 }}
                                    onClick={(e) => e.stopPropagation()}
                                    className={cn(
                                      'absolute -top-12 z-30 flex items-center gap-1 rounded-full border border-slate-200/90 bg-white px-2 py-1 shadow-xl dark:border-white/15 dark:bg-[#1E222E]',
                                      isMine ? 'right-0' : 'left-0',
                                    )}
                                  >
                                    {REACTION_EMOJIS.map((em) => (
                                      <button
                                        key={em}
                                        type="button"
                                        onClick={() => {
                                          setEmojiMenuMsgId(null)
                                          void alternarReaccion(msg.idMensaje, em)
                                        }}
                                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-base transition hover:scale-125 hover:bg-slate-100 dark:hover:bg-white/10"
                                      >
                                        {em}
                                      </button>
                                    ))}
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              {/* Burbuja principal (tocar en móvil abre acciones rápidas) */}
                              <div
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setActiveActionMsgId((cur) =>
                                    cur === msg.idMensaje ? null : msg.idMensaje,
                                  )
                                }}
                                className={cn(
                                  'rounded-[18px] px-3.5 py-2 text-[13px] leading-relaxed shadow-xs transition-all',
                                  isHighlighted && 'ring-2 ring-amber-400 ring-offset-2',
                                  isDeleted
                                    ? 'cursor-pointer border border-dashed border-slate-300 bg-white/70 italic text-slate-400 dark:border-white/15 dark:bg-white/5 dark:text-slate-500'
                                    : isMine
                                      ? 'rounded-br-[5px] bg-gradient-to-br from-orange-500 to-orange-600 text-white'
                                      : 'rounded-bl-[5px] border border-slate-200/80 bg-white text-slate-800 dark:border-white/10 dark:bg-[#1A1E28] dark:text-slate-100',
                                )}
                              >
                                {/* Cita a mensaje respondido */}
                                {!isDeleted && msg.replyToId && (
                                  <button
                                    type="button"
                                    onClick={() => scrollToOriginalMessage(msg.replyToId!)}
                                    className={cn(
                                      'mb-2 flex w-full cursor-pointer flex-col rounded-xl border-l-[3px] px-2.5 py-1.5 text-left transition',
                                      isMine
                                        ? 'border-white/80 bg-black/15 hover:bg-black/22'
                                        : 'border-orange-500 bg-orange-500/8 hover:bg-orange-500/14',
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        'text-[10px] font-extrabold',
                                        isMine ? 'text-amber-200' : 'text-orange-600 dark:text-orange-400',
                                      )}
                                    >
                                      {msg.replyToNombre || 'Mensaje citado'}
                                    </span>
                                    <span
                                      className={cn(
                                        'line-clamp-2 text-[11px]',
                                        isMine ? 'text-white/85' : 'text-slate-600 dark:text-slate-300',
                                      )}
                                    >
                                      {msg.replyToPreview || '...'}
                                    </span>
                                  </button>
                                )}

                                {/* Contenido según tipo */}
                                {isDeleted ? (
                                  <div className="flex items-center gap-1.5 text-xs">
                                    <Ban className="h-3.5 w-3.5 shrink-0" />
                                    <span>Este mensaje fue eliminado</span>
                                  </div>
                                ) : msg.tipoMensaje === 'IMAGE' && msg.archivoData ? (
                                  <div className="space-y-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setLightboxImage({
                                          src: msg.archivoData!,
                                          title: msg.archivoNombre || msg.contenido,
                                        })
                                      }
                                      className="block cursor-pointer overflow-hidden rounded-xl"
                                    >
                                      <img
                                        src={msg.archivoData}
                                        alt={msg.archivoNombre || 'Imagen adjunta'}
                                        className="max-h-56 w-full rounded-xl object-cover transition hover:scale-[1.02]"
                                      />
                                    </button>
                                    {msg.contenido && msg.contenido !== msg.archivoNombre && (
                                      <p className="whitespace-pre-wrap break-words text-xs">
                                        {msg.contenido}
                                      </p>
                                    )}
                                  </div>
                                ) : msg.tipoMensaje === 'FILE' && msg.archivoData ? (
                                  <div className="space-y-1.5">
                                    <a
                                      href={msg.archivoData}
                                      download={msg.archivoNombre || 'documento'}
                                      className={cn(
                                        'flex items-center gap-2.5 rounded-xl p-2.5 transition',
                                        isMine
                                          ? 'bg-black/15 text-white hover:bg-black/22'
                                          : 'bg-slate-100 text-slate-800 hover:bg-slate-200/80 dark:bg-white/8 dark:text-white',
                                      )}
                                    >
                                      <span
                                        className={cn(
                                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                                          isMine ? 'bg-white/20' : 'bg-orange-500/15 text-orange-600',
                                        )}
                                      >
                                        <FileText className="h-4 w-4" />
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <div className="truncate text-xs font-bold">
                                          {msg.archivoNombre || 'Archivo adjunto'}
                                        </div>
                                        <div
                                          className={cn(
                                            'text-[10px]',
                                            isMine ? 'text-white/80' : 'text-slate-500 dark:text-slate-400',
                                          )}
                                        >
                                          Toca para descargar
                                        </div>
                                      </div>
                                      <Download className="h-4 w-4 shrink-0 opacity-80" />
                                    </a>
                                  </div>
                                ) : msg.tipoMensaje === 'AUDIO' && msg.archivoData ? (
                                  <AudioMessagePlayer
                                    src={msg.archivoData}
                                    duracion={msg.audioDuracion}
                                    isMine={isMine}
                                  />
                                ) : msg.tipoMensaje === 'LOCATION' &&
                                  msg.latitud != null &&
                                  msg.longitud != null ? (
                                  <div className="min-w-[215px] space-y-2">
                                    <div
                                      className={cn(
                                        'rounded-xl p-2.5',
                                        isMine
                                          ? 'bg-black/15'
                                          : 'border border-slate-200/80 bg-slate-50 dark:border-white/10 dark:bg-white/6',
                                      )}
                                    >
                                      <div className="flex items-center gap-2">
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white shadow-sm">
                                          <MapPin className="h-4 w-4" />
                                        </span>
                                        <div className="min-w-0">
                                          <div className="truncate text-xs font-bold">
                                            {msg.ubicacionEtiqueta || 'Ubicación en vivo'}
                                          </div>
                                          <div
                                            className={cn(
                                              'font-mono text-[10px]',
                                              isMine ? 'text-white/80' : 'text-slate-500 dark:text-slate-400',
                                            )}
                                          >
                                            {Number(msg.latitud).toFixed(5)}, {Number(msg.longitud).toFixed(5)}
                                          </div>
                                        </div>
                                      </div>
                                      <a
                                        href={`https://www.google.com/maps?q=${msg.latitud},${msg.longitud}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cn(
                                          'mt-2 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-bold transition',
                                          isMine
                                            ? 'bg-white/22 text-white hover:bg-white/30'
                                            : 'bg-orange-500 text-white hover:bg-orange-600',
                                        )}
                                      >
                                        Ver en Google Maps
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="whitespace-pre-wrap break-words">{msg.contenido}</p>
                                )}

                                {/* Pill interactiva de #VALE */}
                                {!isDeleted && msg.codigoValeRef && (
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

                                {/* Hora + doble check estilo WhatsApp */}
                                <div
                                  className={cn(
                                    'mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums',
                                    isDeleted
                                      ? 'text-slate-400'
                                      : isMine
                                        ? 'text-white/80'
                                        : 'text-slate-400',
                                  )}
                                >
                                  <span>{formatHoraCorta(msg.fechaEnvio)}</span>
                                  {isMine && !isDeleted && (
                                    <CheckCheck
                                      className={cn(
                                        'h-3.5 w-3.5',
                                        activeContact?.enLinea ? 'text-sky-200' : 'text-white/75',
                                      )}
                                    />
                                  )}
                                </div>
                              </div>

                              {/* Reacciones debajo de la burbuja */}
                              {!isDeleted && reactions.length > 0 && (
                                <div
                                  className={cn(
                                    'mt-1 flex flex-wrap gap-1',
                                    isMine ? 'justify-end' : 'justify-start',
                                  )}
                                >
                                  {reactions.map((r) => {
                                    const reactedByMe = user?.dni ? r.dnis.includes(user.dni) : false
                                    return (
                                      <button
                                        key={r.emoji}
                                        type="button"
                                        onClick={() => void alternarReaccion(msg.idMensaje, r.emoji)}
                                        className={cn(
                                          'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold shadow-2xs transition active:scale-95',
                                          reactedByMe
                                            ? 'border-orange-400 bg-orange-500/15 text-orange-700 dark:text-orange-300'
                                            : 'border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-200',
                                        )}
                                      >
                                        <span>{r.emoji}</span>
                                        <span className="text-[10px] tabular-nums">{r.dnis.length}</span>
                                      </button>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                          </motion.div>
                        </div>
                      )
                    })
                  )}

                  {/* Indicador animado de 3 puntos ("está escribiendo...") */}
                  <AnimatePresence>
                    {typingUsers.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.96 }}
                        className="flex items-center gap-2"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500/15 text-[10px] font-bold text-orange-600 dark:text-orange-400">
                          {getInitials(typingUsers[0].nombre)}
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200/80 bg-white px-3.5 py-2 shadow-xs dark:border-white/10 dark:bg-[#1A1E28]">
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

                {/* Barra de cita activa al responder */}
                <AnimatePresence>
                  {replyingTo && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="flex items-center justify-between gap-2 border-t border-slate-200/80 bg-white px-4 py-2 dark:border-white/10 dark:bg-[#171A24]"
                    >
                      <div className="min-w-0 flex-1 border-l-[3px] border-orange-500 pl-2.5">
                        <div className="text-[10px] font-extrabold text-orange-600 dark:text-orange-400">
                          Respondiendo a {replyingTo.remitenteNombre}
                        </div>
                        <div className="truncate text-xs text-slate-600 dark:text-slate-300">
                          {replyingTo.tipoMensaje === 'AUDIO'
                            ? '🎙️ Nota de voz'
                            : replyingTo.tipoMensaje === 'IMAGE'
                              ? '📷 Imagen adjunta'
                              : replyingTo.tipoMensaje === 'FILE'
                                ? `📎 ${replyingTo.archivoNombre || 'Documento'}`
                                : replyingTo.tipoMensaje === 'LOCATION'
                                  ? '📍 Ubicación GPS'
                                  : replyingTo.contenido}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        aria-label="Cancelar respuesta"
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Composer Pro con Adjuntos, Ubicación GPS y Grabadora de Audio */}
                <div className="relative border-t border-slate-200/80 bg-white p-3 dark:border-white/10 dark:bg-[#14171F]">
                  {/* Popover menú de adjuntos estilo Apple */}
                  <AnimatePresence>
                    {attachMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.94 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        className="absolute bottom-[68px] left-3 z-30 w-56 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/98 p-1.5 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-[#1B1F2B]/98"
                      >
                        <button
                          type="button"
                          onClick={() => imageInputRef.current?.click()}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-orange-500/10 hover:text-orange-600 dark:text-slate-200"
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
                            <ImageIcon className="h-4 w-4" />
                          </span>
                          <div>
                            <div>Foto o imagen</div>
                            <div className="text-[10px] font-normal text-slate-400">Desde tu dispositivo</div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => docInputRef.current?.click()}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-orange-500/10 hover:text-orange-600 dark:text-slate-200"
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                            <FileText className="h-4 w-4" />
                          </span>
                          <div>
                            <div>Documento</div>
                            <div className="text-[10px] font-normal text-slate-400">PDF, Excel o Word</div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={handleShareLocation}
                          disabled={sendingLocation}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-orange-500/10 hover:text-orange-600 dark:text-slate-200"
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                            <MapPin className="h-4 w-4" />
                          </span>
                          <div>
                            <div>Ubicación</div>
                            <div className="text-[10px] font-normal text-slate-400">Tu ubicación actual</div>
                          </div>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {recording ? (
                    /* Barra activa de grabación de nota de voz */
                    <div className="flex items-center gap-2.5 rounded-full border border-rose-300 bg-rose-50 px-3 py-1.5 dark:border-rose-500/30 dark:bg-rose-500/12">
                      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
                      <span className="font-mono text-xs font-extrabold tabular-nums text-rose-600 dark:text-rose-300">
                        {Math.floor(recordSeconds / 60)}:{String(recordSeconds % 60).padStart(2, '0')}
                      </span>
                      <div className="flex flex-1 items-center gap-1 overflow-hidden">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((bar) => (
                          <motion.span
                            key={bar}
                            animate={{ height: ['4px', `${10 + ((bar * 7) % 14)}px`, '4px'] }}
                            transition={{
                              duration: 0.65,
                              repeat: Infinity,
                              delay: bar * 0.06,
                            }}
                            className="w-1 rounded-full bg-rose-400"
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => stopVoiceRecording(true)}
                        title="Cancelar grabación"
                        aria-label="Cancelar grabación"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-slate-600 shadow-2xs transition hover:text-rose-600 dark:bg-[#1C202B] dark:text-slate-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stopVoiceRecording(false)}
                        title="Enviar nota de voz"
                        aria-label="Enviar nota de voz"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md transition hover:brightness-105"
                      >
                        <Square className="h-3.5 w-3.5 fill-current" />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSendText} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAttachMenuOpen((o) => !o)}
                        title="Adjuntar foto, documento o ubicación GPS"
                        aria-label="Adjuntar archivo o ubicación"
                        className={cn(
                          'flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition',
                          attachMenuOpen
                            ? 'border-orange-400 bg-orange-500/12 text-orange-600'
                            : 'border-slate-200/90 bg-slate-50 text-slate-600 hover:border-orange-400 hover:text-orange-600 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-300',
                        )}
                      >
                        <Paperclip className="h-4 w-4" />
                      </button>

                      <input
                        ref={inputRef}
                        value={texto}
                        onChange={(e) => handleInputChange(e.target.value)}
                        maxLength={750}
                        placeholder={
                          activeContact
                            ? `Mensaje a ${activeContact.nombre.split(' ')[0]}...`
                            : `Mensaje en #${activeCanal}...`
                        }
                        className="apple-input flex-1 rounded-full px-4 py-2.5 text-xs"
                      />

                      {texto.trim() ? (
                        <motion.button
                          type="submit"
                          whileTap={{ scale: 0.92 }}
                          disabled={enviando}
                          aria-label="Enviar mensaje"
                          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/25 transition hover:brightness-105 disabled:opacity-50"
                        >
                          <Send className="h-4 w-4" />
                        </motion.button>
                      ) : (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          disabled={enviando}
                          onClick={() => void startVoiceRecording()}
                          title="Grabar nota de voz"
                          aria-label="Grabar nota de voz"
                          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-900 text-white shadow-sm transition hover:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-600"
                        >
                          <Mic className="h-4 w-4" />
                        </motion.button>
                      )}
                    </form>
                  )}
                </div>
              </>
            )}

            {/* Modal Apple Action Sheet: Eliminar para mí / para todos */}
            <AnimatePresence>
              {deleteTarget && (
                <div className="absolute inset-0 z-40 flex items-end justify-center bg-slate-950/45 p-4 backdrop-blur-[2px] sm:items-center">
                  <motion.div
                    initial={{ opacity: 0, y: 20, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 12, scale: 0.96 }}
                    className="w-full max-w-[330px] overflow-hidden rounded-[22px] border border-slate-200/80 bg-white p-4 shadow-2xl dark:border-white/10 dark:bg-[#181C26]"
                  >
                    <h3 className="text-center text-sm font-extrabold text-slate-900 dark:text-white">
                      ¿Desea eliminar este mensaje?
                    </h3>

                    <div className="mt-4 space-y-2">
                      {canDeleteForEveryone(deleteTarget) && (
                        <button
                          type="button"
                          onClick={() => void confirmDelete('PARA_TODOS')}
                          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Eliminar para todos
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void confirmDelete('PARA_MI')}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/6 dark:text-slate-100 dark:hover:bg-white/10"
                      >
                        Eliminar solo para mí
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(null)}
                        className="w-full cursor-pointer rounded-xl py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                      >
                        Cancelar
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Lightbox para ver fotos adjuntas en grande */}
            <AnimatePresence>
              {lightboxImage && (
                <div
                  onClick={() => setLightboxImage(null)}
                  className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    onClick={(e) => e.stopPropagation()}
                    className="relative max-h-[88vh] max-w-3xl overflow-hidden rounded-2xl bg-slate-900 shadow-2xl"
                  >
                    <div className="flex items-center justify-between gap-3 bg-black/50 px-4 py-2.5 text-white">
                      <span className="truncate text-xs font-semibold">{lightboxImage.title}</span>
                      <div className="flex items-center gap-2">
                        <a
                          href={lightboxImage.src}
                          download={lightboxImage.title || 'imagen.jpg'}
                          className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold hover:bg-white/25"
                        >
                          Descargar
                        </a>
                        <button
                          type="button"
                          onClick={() => setLightboxImage(null)}
                          className="rounded-lg bg-white/15 p-1 hover:bg-white/25"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <img
                      src={lightboxImage.src}
                      alt={lightboxImage.title}
                      className="max-h-[78vh] w-full object-contain"
                    />
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
