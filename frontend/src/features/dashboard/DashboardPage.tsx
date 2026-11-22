import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowUpRight,
  Ban,
  CheckCircle2,
  FilePlus2,
  FileText,
  Fuel,
  Layers,
  Receipt,
  RefreshCw,
  Search,
  BarChart3,
} from 'lucide-react'
import { useVales } from '@/hooks/useVales'
import type { Vale } from '@/types/vale'
import {
  AnimatedNumber,
  Button,
  EmptyState,
  EstadoBadge,
  GlassCard,
  PanelHeader,
  SegmentedControl,
} from '@/components/ui/Primitives'
import { ValeDrawer } from '@/components/ui/ValeDrawer'
import { cn, fechaHora, moneda, numero } from '@/lib/formatters'

type EstadoFilter = 'ALL' | '0' | '1' | '3' | '4'

export function DashboardPage() {
  const { data: vales = [], isLoading, isFetching, refetch } = useVales()
  const [estadoFilter, setEstadoFilter] = useState<EstadoFilter>('ALL')
  const [busqueda, setBusqueda] = useState('')
  const [selectedVale, setSelectedVale] = useState<Vale | null>(null)

  const stats = useMemo(() => {
    const emitidos = vales.filter((v) => v.estadoVale === 0).length
    const autorizados = vales.filter((v) => v.estadoVale === 1).length
    const usados = vales.filter((v) => v.estadoVale === 3).length
    const anulados = vales.filter((v) => v.estadoVale === 4).length
    const gastoUsado = vales
      .filter((v) => v.estadoVale === 3 && v.importe != null)
      .reduce((acc, v) => acc + Number(v.importe || 0), 0)
    return { total: vales.length, emitidos, autorizados, usados, anulados, gastoUsado }
  }, [vales])

  const filteredVales = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return [...vales]
      .reverse()
      .filter((v) => estadoFilter === 'ALL' || String(v.estadoVale) === estadoFilter)
      .filter(
        (v) =>
          !q ||
          v.codigoVale.toLowerCase().includes(q) ||
          v.codProveedor.toLowerCase().includes(q) ||
          v.idSuministro.toLowerCase().includes(q) ||
          (v.ticket ?? '').toLowerCase().includes(q) ||
          String(v.codigoFactura ?? '').includes(q),
      )
  }, [vales, estadoFilter, busqueda])

  const kpiCards = [
    {
      label: 'Total Vales',
      value: stats.total,
      note: `Consumo líquido ${moneda(stats.gastoUsado)}`,
      icon: Layers,
      gradient: 'from-[#0A84FF] to-[#4F46E5]',
      accentBg: 'bg-blue-500/10 text-[#0071E3] dark:text-[#38BDF8]',
    },
    {
      label: 'Emitidos',
      value: stats.emitidos,
      note: 'Estado 0 · Por autorizar',
      icon: FilePlus2,
      gradient: 'from-amber-400 to-orange-500',
      accentBg: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
    },
    {
      label: 'Autorizados',
      value: stats.autorizados,
      note: 'Estado 1 · Listos en grifo',
      icon: CheckCircle2,
      gradient: 'from-sky-400 to-blue-600',
      accentBg: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
    },
    {
      label: 'Usados',
      value: stats.usados,
      note: 'Estado 3 · Cerrados con ticket',
      icon: Fuel,
      gradient: 'from-emerald-400 to-teal-600',
      accentBg: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
    },
    {
      label: 'Anulados',
      value: stats.anulados,
      note: 'Estado 4 · Cancelados',
      icon: Ban,
      gradient: 'from-rose-400 to-pink-600',
      accentBg: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
    },
  ]

  const quickActions = [
    { to: '/registrar', label: 'Registrar vale', desc: 'Chofer emite vale', icon: FilePlus2, color: 'text-[#0071E3] bg-blue-500/10' },
    { to: '/autorizar', label: 'Autorizar vale', desc: 'Aprobación de Jefatura', icon: CheckCircle2, color: 'text-sky-600 bg-sky-500/10' },
    { to: '/atencion', label: 'Registrar atención', desc: 'Despacho y ticket automático', icon: Fuel, color: 'text-emerald-600 bg-emerald-500/10' },
    { to: '/facturas', label: 'Asociar factura', desc: 'Liquidación por grifo', icon: Receipt, color: 'text-indigo-600 bg-indigo-500/10' },
    { to: '/anular', label: 'Anular vale', desc: 'Solo no usados', icon: Ban, color: 'text-rose-600 bg-rose-500/10' },
    { to: '/pdf', label: 'Generar PDF', desc: 'Comprobante A4', icon: FileText, color: 'text-violet-600 bg-violet-500/10' },
    { to: '/gastos', label: 'Consultar gastos', desc: 'Analítica anual y mensual', icon: BarChart3, color: 'text-amber-600 bg-amber-500/10' },
  ]

  return (
    <div className="space-y-6">
      {/* Bento KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((card, index) => {
          const Icon = card.icon
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -3 }}
              className="apple-glass relative overflow-hidden rounded-[20px] p-5"
            >
              <div className={cn('h-1 w-full rounded-full bg-gradient-to-r mb-4 opacity-85', card.gradient)} />
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {card.label}
                  </span>
                  <div className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    <AnimatedNumber value={card.value} />
                  </div>
                </div>
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl', card.accentBg)}>
                  <Icon className="h-5 w-5" strokeWidth={1.85} />
                </span>
              </div>
              <p className="mt-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {card.note}
              </p>
            </motion.div>
          )
        })}
      </div>

      {/* Accesos Rápidos & Flujo */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-7">
          <PanelHeader
            title="Módulos operativos"
            subtitle="Accesos directos a cada etapa del flujo de abastecimiento"
          />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {quickActions.map((act) => {
              const Icon = act.icon
              return (
                <Link
                  key={act.to}
                  to={act.to}
                  className="group flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white/60 p-3.5 transition-all hover:border-blue-400/50 hover:bg-white hover:shadow-md dark:border-white/8 dark:bg-slate-800/40 dark:hover:border-blue-400/40 dark:hover:bg-slate-800/80"
                >
                  <div className="flex items-center gap-3">
                    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', act.color)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {act.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {act.desc}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0071E3] dark:text-slate-600" />
                </Link>
              )
            })}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-5">
          <PanelHeader
            title="Políticas operativas"
            subtitle="Reglas vigentes que garantizan el control de cada abastecimiento"
          />
          <div className="space-y-3 text-xs">
            {[
              { step: '1', title: 'Chofer emite vale (Estado 0)', text: 'Un grifo y un combustible por vale, con precio automático de contrato o lista.' },
              { step: '2', title: 'Un Jefe autoriza (Estado 1)', text: 'Bloquea auto-autorizaciones; solo un Jefe aprueba cada vale.' },
              { step: '3', title: 'Atención y cierre (Estado 3 - USADO)', text: 'Genera ticket automático TCK-AAAA-NNNNN. Si consume menos de lo autorizado, ahí se cierra.' },
              { step: '4', title: 'Liquidación de Factura / Anulación', text: 'Agrupa vales usados del mismo grifo. Solo vales no usados (0 o 1) pueden anularse.' },
            ].map((item) => (
              <div
                key={item.step}
                className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/75 p-3 dark:border-white/8 dark:bg-slate-800/45"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0071E3] text-[11px] font-bold text-white">
                  {item.step}
                </span>
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{item.title}</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {item.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Tabla de Vales en Tiempo Real */}
      <GlassCard>
        <PanelHeader
          title="Historial reciente de vales"
          subtitle="Haz clic en cualquier fila para inspeccionar su trazabilidad completa"
          action={
            <Button variant="secondary" size="sm" onClick={() => refetch()} loading={isFetching}>
              <RefreshCw className="h-3.5 w-3.5" />
              Actualizar
            </Button>
          }
        />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            value={estadoFilter}
            onChange={setEstadoFilter}
            options={[
              { value: 'ALL', label: 'Todos', badge: stats.total },
              { value: '0', label: 'Emitidos', badge: stats.emitidos },
              { value: '1', label: 'Autorizados', badge: stats.autorizados },
              { value: '3', label: 'Usados', badge: stats.usados },
              { value: '4', label: 'Anulados', badge: stats.anulados },
            ]}
          />

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Filtrar código, ticket o RUC..."
              className="apple-input pl-9"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2.5 py-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/70" />
            ))}
          </div>
        ) : filteredVales.length === 0 ? (
          <EmptyState
            icon={Fuel}
            title="Sin vales coincidentes"
            description="No hay vales que coincidan con el filtro aplicado en este momento."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/70 dark:border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Suministro</th>
                  <th className="px-4 py-3">Proveedor / Contrato</th>
                  <th className="px-4 py-3 text-right">Galones</th>
                  <th className="px-4 py-3 text-right">Importe</th>
                  <th className="px-4 py-3">Ticket / Factura</th>
                  <th className="px-4 py-3">Emisión</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
                {filteredVales.slice(0, 20).map((vale) => (
                  <tr
                    key={vale.codigoVale}
                    onClick={() => setSelectedVale(vale)}
                    className="cursor-pointer transition-colors hover:bg-blue-500/[0.05] dark:hover:bg-blue-400/[0.06]"
                  >
                    <td className="px-4 py-3 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {vale.codigoVale}
                    </td>
                    <td className="px-4 py-3">
                      <EstadoBadge estado={vale.estadoVale} />
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">
                      {vale.idSuministro}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium tabular-nums text-slate-700 dark:text-slate-200">
                        {vale.codProveedor}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {vale.nroContrato || 'Sin contrato'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700 dark:text-slate-200">
                      {vale.cantidadConsumida != null
                        ? `${numero(vale.cantidadConsumida)} / ${numero(vale.cantidadEmitida)}`
                        : numero(vale.cantidadEmitida)}{' '}
                      gal
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                      {vale.importe != null
                        ? moneda(vale.importe)
                        : moneda(vale.cantidadEmitida * vale.precio)}
                    </td>
                    <td className="px-4 py-3">
                      {vale.ticket ? (
                        <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {vale.ticket}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                      {vale.codigoFactura != null && (
                        <div className="text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
                          Fact. #{vale.codigoFactura}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {fechaHora(vale.fechaEmision)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      <ValeDrawer vale={selectedVale} onClose={() => setSelectedVale(null)} />
    </div>
  )
}
