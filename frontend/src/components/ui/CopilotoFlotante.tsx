import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Bot, Send, Sparkles, X } from 'lucide-react'
import { useVales } from '@/hooks/useVales'
import { proService } from '@/services/proService'
import { useAuth } from '@/app/AuthContext'
import { cn, moneda, numero } from '@/lib/formatters'
import type { ModuleId } from '@/types/auth'

interface ChatMsg {
  id: string
  role: 'bot' | 'user'
  text: string
  highlights?: Array<{ label: string; value: string }>
  action?: { label: string; path: string; moduleId?: ModuleId }
}

const SUGGESTIONS = [
  '¿Cuánto gastamos este año?',
  '¿Hay alertas antifraude?',
  '¿Cuál es el grifo más barato?',
  '¿Qué vehículo rinde mejor?',
  '¿Cuántos vales están pendientes?',
]

export function CopilotoFlotante() {
  const navigate = useNavigate()
  const { user, canAccess } = useAuth()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      role: 'bot',
      text: `Hola ${user?.nombreCompleto?.split(' ')[0] || ''}. Soy el Copiloto Logística360 conectado en tiempo real a tu flota. Pregúntame sobre gastos, alertas antifraude, grifos, rendimiento km/gal o vales pendientes.`,
    },
  ])

  const { data: vales = [] } = useVales()
  const canIntel = canAccess('antifraude')

  const grifosQuery = useQuery({
    queryKey: ['catalogos', 'grifos-mapa'],
    queryFn: proService.listarGrifosMapa,
    enabled: open,
  })
  const alertasQuery = useQuery({
    queryKey: ['inteligencia', 'alertas'],
    queryFn: proService.obtenerAlertas,
    enabled: open && canIntel,
  })
  const flotaQuery = useQuery({
    queryKey: ['inteligencia', 'flota'],
    queryFn: proService.obtenerRendimientoFlota,
    enabled: open && canIntel,
  })
  const presupuestosQuery = useQuery({
    queryKey: ['inteligencia', 'presupuestos'],
    queryFn: () => proService.obtenerPresupuestos(),
    enabled: open && canIntel,
  })

  const buildReply = (question: string): ChatMsg => {
    const q = question.toLowerCase()
    const id = `bot-${Date.now()}`

    const emitidos = vales.filter((v) => v.estadoVale === 0 && v.estado)
    const autorizados = vales.filter((v) => v.estadoVale === 1 && v.estado)
    const usados = vales.filter((v) => v.estadoVale === 3 && v.estado)
    const sinFactura = usados.filter((v) => v.codigoFactura == null)
    const gastoTotal = usados.reduce((acc, v) => acc + Number(v.importe || 0), 0)
    const galonesTotal = usados.reduce((acc, v) => acc + Number(v.cantidadConsumida || 0), 0)

    if (q.includes('alerta') || q.includes('fraude') || q.includes('anomal')) {
      if (!canIntel) {
        return {
          id,
          role: 'bot',
          text: 'El módulo de Control Antifraude está restringido a Jefatura, Contabilidad o Administración.',
        }
      }
      const res = alertasQuery.data
      const top = res?.alertas?.[0]
      return {
        id,
        role: 'bot',
        text: top
          ? `Detecté ${res?.totalAlertas ?? 0} alerta(s) activas. La más prioritaria es: ${top.titulo} (Vale #${top.codigoVale}).`
          : 'No hay alertas antifraude activas en este momento. Todas las operaciones están dentro de los límites.',
        highlights: [
          { label: 'Alertas Altas', value: String(res?.severidadAlta ?? 0) },
          { label: 'Alertas Medias', value: String(res?.severidadMedia ?? 0) },
          { label: 'Impacto S/C', value: moneda(res?.ahorroPerdidoEstimado ?? 0) },
        ],
        action: { label: 'Abrir Control Antifraude', path: '/antifraude', moduleId: 'antifraude' },
      }
    }

    if (q.includes('grifo') || q.includes('barato') || q.includes('precio') || q.includes('mapa')) {
      const grifos = grifosQuery.data ?? []
      let best: { grifo: string; precio: number; fuel: string; contrato: string } | null = null
      for (const g of grifos) {
        for (const t of g.tarifas) {
          const p = Number(t.precio)
          if (!best || p < best.precio) {
            best = { grifo: g.razonSocial, precio: p, fuel: t.descripcion, contrato: g.codContrato }
          }
        }
      }
      return {
        id,
        role: 'bot',
        text: best
          ? `Con ${grifos.length} grifos geolocalizados en la región Piura, la tarifa más baja vigente es en ${best.grifo} (${best.contrato}).`
          : `Tienes ${grifos.length} grifos registrados en el mapa GPS.`,
        highlights: best
          ? [
              { label: 'Mejor tarifa', value: `${moneda(best.precio)}/gal` },
              { label: 'Combustible', value: best.fuel },
              { label: 'Grifos activos', value: String(grifos.length) },
            ]
          : undefined,
        action: { label: 'Abrir Mapa GPS en Registrar', path: '/registrar', moduleId: 'registrar' },
      }
    }

    if (q.includes('veh') || q.includes('rinde') || q.includes('flota') || q.includes('km') || q.includes('od')) {
      if (!canIntel) {
        return {
          id,
          role: 'bot',
          text: 'El ranking de rendimiento km/gal está disponible para Jefatura, Contabilidad y Administración.',
        }
      }
      const flota = flotaQuery.data ?? []
      const lider = flota[0]
      return {
        id,
        role: 'bot',
        text: lider
          ? `La unidad más eficiente actualmente es ${lider.placa} (${lider.descripcion}) con un rendimiento real de ${numero(lider.kmPorGalon)} km/gal.`
          : 'Aún no hay suficientes lecturas de odómetro para calcular el ranking.',
        highlights: lider
          ? [
              { label: 'Unidad líder', value: lider.placa },
              { label: 'Rendimiento', value: `${numero(lider.kmPorGalon)} km/g` },
              { label: 'Odómetro', value: `${numero(lider.kmActual)} km` },
            ]
          : undefined,
        action: { label: 'Ver Ranking de Flota', path: '/antifraude', moduleId: 'antifraude' },
      }
    }

    if (q.includes('presupuesto') || q.includes('tope') || q.includes('semaforo') || q.includes('centro')) {
      if (!canIntel) {
        return {
          id,
          role: 'bot',
          text: 'El semáforo presupuestal está disponible para Jefatura, Contabilidad y Administración.',
        }
      }
      const list = presupuestosQuery.data ?? []
      const rojos = list.filter((p) => p.semaforo === 'ROJO')
      const top = list[0]
      return {
        id,
        role: 'bot',
        text:
          rojos.length > 0
            ? `Hay ${rojos.length} centro(s) de costo en alerta ROJA (>90% del presupuesto). El más exigido es ${rojos[0].codCentroCosto} (${rojos[0].porcentajeUso}%).`
            : top
              ? `Ningún centro de costo está en alerta roja. El mayor consumo actual es ${top.codCentroCosto} con ${top.porcentajeUso}%.`
              : 'No se encontraron presupuestos configurados.',
        highlights: top
          ? [
              { label: 'En Rojo', value: String(rojos.length) },
              { label: 'Mayor uso', value: `${top.porcentajeUso}%` },
              { label: 'Gasto', value: moneda(top.gastoActual) },
            ]
          : undefined,
        action: { label: 'Ver Semáforo Presupuestal', path: '/antifraude', moduleId: 'antifraude' },
      }
    }

    if (q.includes('pendiente') || q.includes('autorizar') || q.includes('factura') || q.includes('cuantos')) {
      return {
        id,
        role: 'bot',
        text: `Actualmente tienes ${emitidos.length} vale(s) por autorizar, ${autorizados.length} listos para despacho en grifo y ${sinFactura.length} usados pendientes de facturar.`,
        highlights: [
          { label: 'Por autorizar', value: String(emitidos.length) },
          { label: 'En grifo', value: String(autorizados.length) },
          { label: 'Por facturar', value: String(sinFactura.length) },
        ],
        action:
          emitidos.length > 0 && canAccess('autorizar')
            ? { label: 'Ir a Autorizar vales', path: '/autorizar', moduleId: 'autorizar' }
            : { label: 'Ir al Panel', path: '/panel' },
      }
    }

    // Default / Gastos
    return {
      id,
      role: 'bot',
      text: `El consumo cerrado acumulado registra ${moneda(gastoTotal)} en ${usados.length} vales atendidos (${numero(galonesTotal)} galones despachados).`,
      highlights: [
        { label: 'Gasto cerrado', value: moneda(gastoTotal) },
        { label: 'Galones', value: `${numero(galonesTotal)} gal` },
        { label: 'Vales usados', value: String(usados.length) },
      ],
      action: canAccess('gastos')
        ? { label: 'Ver Analítica de Gastos', path: '/gastos', moduleId: 'gastos' }
        : { label: 'Ver Panel Principal', path: '/panel' },
    }
  }

  const sendQuestion = (text: string) => {
    const clean = text.trim()
    if (!clean) return
    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: 'user', text: clean }
    const reply = buildReply(clean)
    setMessages((prev) => [...prev, userMsg, reply])
    setInput('')
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    sendQuestion(input)
  }

  return (
    <>
      {/* Botón flotante Apple Pill */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Abrir Copiloto Logística360"
        className="fixed bottom-5 right-5 z-40 flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#14171F] via-[#261710] to-orange-600 px-4 py-3 text-xs font-bold text-white shadow-[0_14px_34px_-6px_rgba(234,88,12,0.55)] ring-1 ring-white/20 backdrop-blur-xl transition hover:brightness-110"
      >
        <Sparkles className="h-4 w-4 text-orange-300" />
        <span className="hidden sm:inline">Copiloto 360</span>
      </motion.button>

      {/* Drawer / Sheet flotante */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="fixed bottom-20 right-4 z-50 flex h-[500px] max-h-[75vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-[26px] border border-slate-200/85 bg-white/95 shadow-2xl backdrop-blur-2xl sm:right-5 dark:border-white/12 dark:bg-[#14171F]/98"
          >
            {/* Header */}
            <div className="energy-surface flex items-center justify-between px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/25 text-orange-300 ring-1 ring-orange-400/35">
                  <Bot className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold">Copiloto Logística360</div>
                  <div className="text-[10px] text-slate-300">Consultas en vivo sobre tu flota</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Cerrar Copiloto"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn('flex flex-col', m.role === 'user' ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed',
                      m.role === 'user'
                        ? 'bg-gradient-to-b from-orange-500 to-orange-600 text-white'
                        : 'border border-slate-200/80 bg-[#F8F7F4] text-slate-800 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-100',
                    )}
                  >
                    <p>{m.text}</p>

                    {m.highlights && (
                      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                        {m.highlights.map((h) => (
                          <div
                            key={h.label}
                            className="rounded-xl border border-slate-200/70 bg-white px-2 py-1.5 text-center dark:border-white/10 dark:bg-[#14171F]"
                          >
                            <div className="truncate text-[9px] uppercase text-slate-400">
                              {h.label}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] font-extrabold tabular-nums text-orange-600 dark:text-orange-400">
                              {h.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {m.action && (!m.action.moduleId || canAccess(m.action.moduleId)) && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false)
                          navigate(m.action!.path)
                        }}
                        className="mt-2.5 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-orange-500/12 px-2.5 py-1 text-[11px] font-bold text-orange-700 hover:bg-orange-500/20 dark:text-orange-300"
                      >
                        {m.action.label}
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Suggestion Chips */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-slate-200/70 px-3 py-2 dark:border-white/10">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendQuestion(s)}
                  className="shrink-0 cursor-pointer rounded-full border border-slate-200/90 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-600 transition hover:border-orange-400 hover:text-orange-600 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-300"
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-slate-200/70 p-2.5 dark:border-white/10"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pregunta sobre gastos, grifos, alertas..."
                className="apple-input !min-h-[36px] !py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 text-white shadow-sm disabled:opacity-40"
                aria-label="Enviar pregunta"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
