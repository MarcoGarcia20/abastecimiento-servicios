import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  FilePlus2,
  Fuel,
  Layers,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import { useVales } from '@/hooks/useVales'
import { NAV_ITEMS, type NavItem } from '@/components/layout/navConfig'
import { MODULE_OWNERS, getRoleMeta } from '@/lib/permissions'
import type { Vale } from '@/types/vale'
import {
  AnimatedNumber,
  Button,
  EmptyState,
  EstadoBadge,
  GlassCard,
  KpiCard,
  PanelHeader,
  SegmentedControl,
} from '@/components/ui/Primitives'
import { ValeDrawer } from '@/components/ui/ValeDrawer'
import { cn, fechaHora, moneda, numero } from '@/lib/formatters'

type EstadoFilter = 'ALL' | '0' | '1' | '3' | '4'

const MODULE_ACCENTS: Record<string, string> = {
  registrar: 'bg-orange-500/12 text-orange-600 dark:text-orange-400',
  autorizar: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
  atencion: 'bg-teal-500/12 text-teal-600 dark:text-teal-300',
  facturas: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
  anular: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
  pdf: 'bg-orange-500/12 text-orange-600 dark:text-orange-400',
  gastos: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { user, canAccess } = useAuth()
  const { notify } = useToast()
  const { data: vales = [], isLoading, isFetching, refetch } = useVales()
  const [estadoFilter, setEstadoFilter] = useState<EstadoFilter>('ALL')
  const [busqueda, setBusqueda] = useState('')
  const [selectedVale, setSelectedVale] = useState<Vale | null>(null)
  const [shakingId, setShakingId] = useState<string | null>(null)

  const roleMeta = getRoleMeta(user?.codCargo)

  const stats = useMemo(() => {
    const emitidos = vales.filter((v) => v.estadoVale === 0).length
    const autorizados = vales.filter((v) => v.estadoVale === 1).length
    const usados = vales.filter((v) => v.estadoVale === 3).length
    const anulados = vales.filter((v) => v.estadoVale === 4).length
    const sinFactura = vales.filter((v) => v.estadoVale === 3 && v.codigoFactura == null).length
    const gastoUsado = vales
      .filter((v) => v.estadoVale === 3 && v.importe != null)
      .reduce((acc, v) => acc + Number(v.importe || 0), 0)
    return { total: vales.length, emitidos, autorizados, usados, anulados, sinFactura, gastoUsado }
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

  const quickModules = useMemo(() => NAV_ITEMS.filter((i) => i.id !== 'panel'), [])

  const handleModuleClick = (item: NavItem) => {
    if (canAccess(item.id)) {
      navigate(item.path)
      return
    }
    setShakingId(item.id)
    window.setTimeout(() => setShakingId((prev) => (prev === item.id ? null : prev)), 420)
    notify(
      'Usted no tiene permiso para esta operación',
      'error',
      `El módulo "${item.label}" está reservado para: ${MODULE_OWNERS[item.id]}.`,
    )
  }

  return (
    <div className="space-y-6">
      {/* Personalized Executive Hero Banner */}
      <section className="energy-surface relative overflow-hidden rounded-[24px] p-5 text-white shadow-xl sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-orange-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-amber-500/15 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-orange-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                <Sparkles className="h-3.5 w-3.5" />
                {roleMeta.label}
              </span>
              {user?.dni && (
                <span className="rounded-full border border-white/15 bg-white/8 px-2.5 py-1 font-mono text-[11px] text-slate-300">
                  DNI {user.dni}
                </span>
              )}
            </div>

            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              Hola, {user?.nombreCompleto || 'Equipo Operativo'}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {roleMeta.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/6 px-4 py-2.5 text-xs backdrop-blur-md">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Consumo cerrado
              </div>
              <div className="mt-0.5 text-base font-extrabold tabular-nums text-orange-300">
                {moneda(stats.gastoUsado)}
              </div>
            </div>

            <Button size="lg" onClick={() => navigate(roleMeta.ctaPath)}>
              <span>{roleMeta.ctaLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Bento KPI Row (Recycled KpiCard) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <KpiCard
          label="Total Vales"
          value={<AnimatedNumber value={stats.total} />}
          sub={`${stats.sinFactura} por facturar`}
          tone="orange"
          icon={Layers}
        />
        <KpiCard
          label="Emitidos"
          value={<AnimatedNumber value={stats.emitidos} />}
          sub="Estado 0 · Por autorizar"
          tone="amber"
          icon={FilePlus2}
        />
        <KpiCard
          label="Autorizados"
          value={<AnimatedNumber value={stats.autorizados} />}
          sub="Estado 1 · Listos en grifo"
          tone="sky"
          icon={CheckCircle2}
        />
        <KpiCard
          label="Usados"
          value={<AnimatedNumber value={stats.usados} />}
          sub="Estado 3 · Con ticket"
          tone="teal"
          icon={Fuel}
        />
        <div className="col-span-2 lg:col-span-1">
          <KpiCard
            label="Anulados"
            value={<AnimatedNumber value={stats.anulados} />}
            sub="Estado 4 · Cancelados"
            tone="rose"
            icon={Ban}
          />
        </div>
      </div>

      {/* Accesos Rápidos (Role-Aware) & Políticas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-7">
          <PanelHeader
            title="Módulos operativos"
            subtitle="Los módulos con candado requieren un perfil distinto al tuyo"
          />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {quickModules.map((item) => {
              const Icon = item.icon
              const allowed = canAccess(item.id)
              const isShaking = shakingId === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleModuleClick(item)}
                  className={cn(
                    'group flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-all',
                    allowed
                      ? 'cursor-pointer border-slate-200/75 bg-white/75 hover:border-orange-400/60 hover:bg-white hover:shadow-md dark:border-white/8 dark:bg-[#1C202B]/55 dark:hover:border-orange-400/40 dark:hover:bg-[#1C202B]'
                      : 'cursor-not-allowed border-slate-200/60 bg-slate-100/60 opacity-65 hover:border-rose-300 hover:bg-rose-50/40 dark:border-white/6 dark:bg-[#14171F]/60 dark:hover:border-rose-500/30',
                    isShaking && 'animate-shake border-rose-400',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                        allowed
                          ? MODULE_ACCENTS[item.id] ?? 'bg-orange-500/12 text-orange-600'
                          : 'bg-slate-200/80 text-slate-400 dark:bg-slate-800 dark:text-slate-500',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {item.label}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {allowed ? item.tag : `Solo ${MODULE_OWNERS[item.id]}`}
                      </div>
                    </div>
                  </div>
                  {allowed ? (
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-orange-600 dark:text-slate-600 dark:group-hover:text-orange-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-rose-500" />
                  )}
                </button>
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
              {
                step: '1',
                title: 'Chofer emite vale (Estado 0)',
                text: 'Un grifo y un combustible por vale, con precio automático de contrato o lista.',
              },
              {
                step: '2',
                title: 'Jefe de Área autoriza (Estado 1)',
                text: 'Bloquea auto-autorizaciones; solo un Jefe aprueba cada solicitud emitida.',
              },
              {
                step: '3',
                title: 'Operador despacha y cierra (Estado 3)',
                text: 'Genera ticket TCK-AAAA-NNNNN. Si consume menos de lo autorizado, el vale se cierra.',
              },
              {
                step: '4',
                title: 'Contador liquida factura',
                text: 'Agrupa vales usados del mismo grifo. Solo vales no usados (0 o 1) pueden anularse.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-[#F8F7F4]/80 p-3 dark:border-white/8 dark:bg-[#1C202B]/60"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-[11px] font-bold text-white shadow-xs">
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

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="overflow-x-auto pb-1 sm:pb-0">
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
          </div>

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
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/70"
              />
            ))}
          </div>
        ) : filteredVales.length === 0 ? (
          <EmptyState
            icon={Fuel}
            title="Sin vales coincidentes"
            description="No hay vales que coincidan con el filtro aplicado en este momento."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/75 dark:border-white/10">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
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
                    className="cursor-pointer transition-colors hover:bg-orange-500/[0.05] dark:hover:bg-orange-400/[0.06]"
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
                        <span className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                          {vale.ticket}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                      {vale.codigoFactura != null && (
                        <div className="text-[10px] font-semibold text-orange-600 dark:text-orange-400">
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
