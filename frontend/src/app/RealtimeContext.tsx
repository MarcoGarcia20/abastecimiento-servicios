import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'
import { getAuthToken, requestJson } from '@/services/apiClient'

export type GrupoCanal = 'general' | 'despacho' | 'alertas'
export type ChatCanal = string // GrupoCanal o privado "dm:dniMenor:dniMayor"

export interface OnlineUser {
  dni: string
  nombre: string
  rol: string
}

export interface ChatContacto {
  dni: string
  nombre: string
  rol: string
  nombreCargo?: string
  correo?: string
  canalDm: string
  enLinea: boolean
  ultimoMensaje?: string | null
  ultimaFecha?: string | null
}

export interface ChatMensaje {
  idMensaje: number
  canal: ChatCanal
  remitenteDni: string
  remitenteNombre: string
  remitenteRol: string
  contenido: string
  codigoValeRef?: string | null
  fechaEnvio: string
}

export interface TypingUser {
  dni: string
  nombre: string
  rol: string
  canal: ChatCanal
}

export interface ValeEventoLive {
  accion: string
  codigoVale: string
  estadoNuevo?: number
  actorNombre: string
  mensaje: string
  timestamp: string
}

interface ChatHistorialResponse {
  canal: ChatCanal
  esPrivado?: boolean
  onlineCount: number
  usuariosEnLinea: OnlineUser[]
  mensajes: ChatMensaje[]
}

interface RealtimeContextValue {
  connected: boolean
  onlineUsers: OnlineUser[]
  contactos: ChatContacto[]
  chatOpen: boolean
  setChatOpen: (open: boolean) => void
  activeCanal: ChatCanal
  setActiveCanal: (canal: ChatCanal) => void
  mensajesPorCanal: Record<string, ChatMensaje[]>
  typingByCanal: Record<string, TypingUser[]>
  unreadPorCanal: Record<string, number>
  unreadCount: number
  loadingHistorial: boolean
  ultimoEventoVale: ValeEventoLive | null
  enviarMensaje: (canal: ChatCanal, contenido: string) => Promise<void>
  notificarEscribiendo: (canal: ChatCanal, escribiendo: boolean) => void
  recargarCanal: (canal: ChatCanal) => Promise<void>
  recargarContactos: () => Promise<void>
  marcarCanalLeido: (canal: ChatCanal) => void
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null)

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth()
  const { notify } = useToast()
  const queryClient = useQueryClient()

  const [connected, setConnected] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([])
  const [rawContactos, setRawContactos] = useState<ChatContacto[]>([])
  const [chatOpen, setChatOpenState] = useState(false)
  const [activeCanal, setActiveCanalState] = useState<ChatCanal>('general')
  const [unreadPorCanal, setUnreadPorCanal] = useState<Record<string, number>>({})
  const [loadingHistorial, setLoadingHistorial] = useState(false)
  const [ultimoEventoVale, setUltimoEventoVale] = useState<ValeEventoLive | null>(null)

  const [mensajesPorCanal, setMensajesPorCanal] = useState<Record<string, ChatMensaje[]>>({
    general: [],
    despacho: [],
    alertas: [],
  })

  const [typingByCanal, setTypingByCanal] = useState<Record<string, TypingUser[]>>({})

  const wsRef = useRef<WebSocket | null>(null)
  const chatOpenRef = useRef(false)
  const activeCanalRef = useRef<ChatCanal>('general')
  const userDniRef = useRef<string | undefined>(undefined)
  const typingTimeoutsRef = useRef<Map<string, number>>(new Map())

  useEffect(() => {
    chatOpenRef.current = chatOpen
  }, [chatOpen])

  useEffect(() => {
    activeCanalRef.current = activeCanal
  }, [activeCanal])

  useEffect(() => {
    userDniRef.current = user?.dni
  }, [user?.dni])

  const marcarCanalLeido = useCallback((canal: ChatCanal) => {
    setUnreadPorCanal((prev) => {
      if (!prev[canal]) return prev
      const next = { ...prev }
      delete next[canal]
      return next
    })
  }, [])

  const setActiveCanal = useCallback(
    (canal: ChatCanal) => {
      setActiveCanalState(canal)
      marcarCanalLeido(canal)
    },
    [marcarCanalLeido],
  )

  const setChatOpen = useCallback((open: boolean) => {
    setChatOpenState(open)
  }, [])

  const recargarContactos = useCallback(async () => {
    if (!isAuthenticated) return
    try {
      const list = await requestJson<ChatContacto[]>('/api/chat/contactos')
      setRawContactos(Array.isArray(list) ? list : [])
    } catch {
      // Silencioso si expiró la sesión
    }
  }, [isAuthenticated])

  const recargarCanal = useCallback(
    async (canal: ChatCanal) => {
      if (!isAuthenticated || !canal) return
      setLoadingHistorial(true)
      try {
        const res = await requestJson<ChatHistorialResponse>(
          `/api/chat/mensajes?canal=${encodeURIComponent(canal)}`,
        )
        setMensajesPorCanal((prev) => ({
          ...prev,
          [canal]: res.mensajes ?? [],
        }))
        if (Array.isArray(res.usuariosEnLinea) && res.usuariosEnLinea.length > 0) {
          setOnlineUsers(res.usuariosEnLinea)
        }
      } catch {
        // Silencioso
      } finally {
        setLoadingHistorial(false)
      }
    },
    [isAuthenticated],
  )

  // Combinar lista de contactos con estado en línea en vivo del WebSocket
  const contactos = useMemo(() => {
    const onlineSet = new Set(onlineUsers.map((u) => u.dni))
    return rawContactos
      .map((c) => ({
        ...c,
        enLinea: onlineSet.has(c.dni) || c.enLinea,
      }))
      .sort((a, b) => {
        if (a.enLinea !== b.enLinea) return a.enLinea ? -1 : 1
        const fA = a.ultimaFecha || ''
        const fB = b.ultimaFecha || ''
        if (fA !== fB) return fB.localeCompare(fA)
        return a.nombre.localeCompare(b.nombre)
      })
  }, [rawContactos, onlineUsers])

  const unreadCount = useMemo(
    () => Object.values(unreadPorCanal).reduce((acc, n) => acc + n, 0),
    [unreadPorCanal],
  )

  useEffect(() => {
    if (isAuthenticated && chatOpen) {
      void recargarContactos()
      if (activeCanal) {
        void recargarCanal(activeCanal)
      }
    }
  }, [isAuthenticated, chatOpen, activeCanal, recargarCanal, recargarContactos])

  useEffect(() => {
    if (isAuthenticated) {
      void recargarContactos()
      void recargarCanal('general')
    } else {
      setMensajesPorCanal({ general: [], despacho: [], alertas: [] })
      setRawContactos([])
      setOnlineUsers([])
      setUnreadPorCanal({})
      setTypingByCanal({})
      setConnected(false)
    }
  }, [isAuthenticated, recargarCanal, recargarContactos])

  // Conexión WebSocket con reconexión exponencial y keep-alive
  useEffect(() => {
    if (!isAuthenticated) {
      wsRef.current?.close()
      wsRef.current = null
      setConnected(false)
      return
    }

    let disposed = false
    let retryMs = 1500
    let reconnectTimer: number | null = null
    let pingTimer: number | null = null

    const conectar = () => {
      if (disposed) return
      const token = getAuthToken()
      if (!token) return

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const url = `${protocol}//${window.location.host}/ws/realtime?token=${encodeURIComponent(token)}`

      try {
        const ws = new WebSocket(url)
        wsRef.current = ws

        ws.onopen = () => {
          if (disposed) return
          setConnected(true)
          retryMs = 1500
          if (pingTimer) window.clearInterval(pingTimer)
          pingTimer = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'PING' }))
            }
          }, 25_000)
        }

        ws.onmessage = (event) => {
          if (disposed) return
          try {
            const data = JSON.parse(event.data)
            if (!data?.type) return

            if (data.type === 'PRESENCE_UPDATE' && Array.isArray(data.usuarios)) {
              setOnlineUsers(data.usuarios)
              return
            }

            if (data.type === 'CHAT_MESSAGE' && data.mensaje) {
              const msg = data.mensaje as ChatMensaje
              const canal = msg.canal || 'general'
              setMensajesPorCanal((prev) => {
                const list = prev[canal] ?? []
                if (list.some((m) => m.idMensaje === msg.idMensaje)) {
                  return prev
                }
                return { ...prev, [canal]: [...list, msg].slice(-100) }
              })

              // Actualizar vista previa del contacto si es DM 1-a-1
              if (canal.startsWith('dm:')) {
                setRawContactos((prev) =>
                  prev.map((c) =>
                    c.canalDm === canal
                      ? { ...c, ultimoMensaje: msg.contenido, ultimaFecha: msg.fechaEnvio }
                      : c,
                  ),
                )
              }

              const esMio = msg.remitenteDni === userDniRef.current
              const viendoEsteCanal = chatOpenRef.current && activeCanalRef.current === canal
              if (!esMio && !viendoEsteCanal) {
                setUnreadPorCanal((prev) => ({
                  ...prev,
                  [canal]: (prev[canal] ?? 0) + 1,
                }))
                if (canal.startsWith('dm:') && !chatOpenRef.current) {
                  notify(
                    `Mensaje directo de ${msg.remitenteNombre.split(' ')[0]}`,
                    'info',
                    msg.contenido.slice(0, 90),
                  )
                }
              }
              return
            }

            if (data.type === 'TYPING') {
              const canal = String(data.canal || 'general')
              const dni = String(data.dni || '')
              if (!dni || dni === userDniRef.current) return
              const key = `${canal}:${dni}`

              const prevTimeout = typingTimeoutsRef.current.get(key)
              if (prevTimeout) window.clearTimeout(prevTimeout)

              if (data.escribiendo) {
                setTypingByCanal((prev) => {
                  const current = prev[canal] ?? []
                  if (current.some((u) => u.dni === dni)) return prev
                  return {
                    ...prev,
                    [canal]: [
                      ...current,
                      { dni, nombre: data.nombre || dni, rol: data.rol || '', canal },
                    ],
                  }
                })
                const timer = window.setTimeout(() => {
                  setTypingByCanal((prev) => ({
                    ...prev,
                    [canal]: (prev[canal] ?? []).filter((u) => u.dni !== dni),
                  }))
                  typingTimeoutsRef.current.delete(key)
                }, 4200)
                typingTimeoutsRef.current.set(key, timer)
              } else {
                setTypingByCanal((prev) => ({
                  ...prev,
                  [canal]: (prev[canal] ?? []).filter((u) => u.dni !== dni),
                }))
                typingTimeoutsRef.current.delete(key)
              }
              return
            }

            if (data.type === 'VALE_EVENTO') {
              const evt: ValeEventoLive = {
                accion: data.accion || 'ACTUALIZADO',
                codigoVale: data.codigoVale || '',
                estadoNuevo: data.estadoNuevo,
                actorNombre: data.actorNombre || 'Equipo',
                mensaje: data.mensaje || 'Actualización en vivo de vale',
                timestamp: data.timestamp || new Date().toISOString(),
              }
              setUltimoEventoVale(evt)

              const keysToRefresh = [
                ['vales'],
                ['vales-pendientes-factura'],
                ['dashboard-alertas'],
                ['dashboard-presupuestos'],
                ['notificaciones-pro'],
                ['gastos-mensuales'],
                ['analitica-avanzada'],
                ['antifraude-alertas'],
                ['antifraude-rendimiento'],
                ['antifraude-presupuestos'],
              ]
              for (const queryKey of keysToRefresh) {
                void queryClient.invalidateQueries({ queryKey })
              }

              notify('En vivo · Sincronizado', 'info', evt.mensaje)
            }
          } catch {
            // Ignorar tramas malformadas
          }
        }

        ws.onclose = () => {
          if (disposed) return
          setConnected(false)
          if (pingTimer) {
            window.clearInterval(pingTimer)
            pingTimer = null
          }
          reconnectTimer = window.setTimeout(() => {
            retryMs = Math.min(retryMs * 1.6, 10_000)
            conectar()
          }, retryMs)
        }

        ws.onerror = () => {
          ws.close()
        }
      } catch {
        setConnected(false)
      }
    }

    conectar()

    return () => {
      disposed = true
      if (reconnectTimer) window.clearTimeout(reconnectTimer)
      if (pingTimer) window.clearInterval(pingTimer)
      typingTimeoutsRef.current.forEach((t) => window.clearTimeout(t))
      typingTimeoutsRef.current.clear()
      wsRef.current?.close()
      wsRef.current = null
    }
  }, [isAuthenticated, queryClient, notify])

  const enviarMensaje = useCallback(async (canal: ChatCanal, contenido: string) => {
    const clean = contenido.trim()
    if (!clean) return

    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'CHAT_SEND', canal, contenido: clean }))
      return
    }

    const saved = await requestJson<ChatMensaje>('/api/chat/mensajes', {
      method: 'POST',
      body: JSON.stringify({ canal, contenido: clean }),
    })
    setMensajesPorCanal((prev) => {
      const list = prev[canal] ?? []
      if (list.some((m) => m.idMensaje === saved.idMensaje)) return prev
      return { ...prev, [canal]: [...list, saved].slice(-100) }
    })
  }, [])

  const notificarEscribiendo = useCallback((canal: ChatCanal, escribiendo: boolean) => {
    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'TYPING', canal, escribiendo }))
    }
  }, [])

  return (
    <RealtimeContext.Provider
      value={{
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
        unreadCount,
        loadingHistorial,
        ultimoEventoVale,
        enviarMensaje,
        notificarEscribiendo,
        recargarCanal,
        recargarContactos,
        marcarCanalLeido,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  )
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext)
  if (!ctx) {
    throw new Error('useRealtime debe usarse dentro de RealtimeProvider')
  }
  return ctx
}
