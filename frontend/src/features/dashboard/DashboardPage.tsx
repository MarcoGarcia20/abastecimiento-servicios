import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  FilePlus2,
  FileSpreadsheet,
  Fuel,
  Layers,
  Lock,
  Receipt,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCircle2,
  Wallet,
} from 'lucide-react'
import { useAuth } from '@/app/AuthContext'
import { useTheme } from '@/app/ThemeContext'
import { useToast } from '@/app/ToastContext'
import { useVales } from '@/hooks/useVales'
import { proService } from '@/services/proService'
import { NAV_ITEMS, type NavItem } from '@/components/layout/navConfig'
import { MODULE_OWNERS, getRoleMeta } from '@/lib/permissions'
import { exportarExcel } from '@/lib/excelExport'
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
import { MESES_CORTOS, cn, fechaHora, moneda, numero } from '@/lib/formatters'

type EstadoFilter = 'ALL' | '0' | '1' | '3' | '4'

const MODULE_ACCENTS: Record<string, string> = {
  registrar: 'bg-orange-500/12 text-orange-600 dark:text-orange-400',
  autorizar: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
  atencion: 'bg-teal-500/12 text-teal-600 dark:text-teal-300',
  facturas: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
  anular: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
  pdf: 'bg-orange-500/12 text-orange-600 dark:text-orange-400',
  gastos: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
  antifraude: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
  admin: 'bg-violet-500/12 text-violet-600 dark:text-violet-300',
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { user, canAccess } = useAuth()
  const { theme } = useTheme()
  const { notify } = useToast()
  const { data: vales = [], isLoading, isFetching, refetch } = useVales()
  const [estadoFilter, setEstadoFilter] = useState<EstadoFilter>('ALL')
  const [busqueda, setBusqueda] = useState('')
  const [selectedVale, setSelectedVale] = useState<Vale | null>(null)
  const [shakingId, setShakingId] = useState<string | null>(null)
  const tableRef = useRef<HTMLDivElement | null>(null)

  const roleMeta = getRoleMeta(user?.codCargo)
  const canSeeInteligencia = canAccess('antifraude')

  const alertasQuery = useQuery({
    queryKey: ['dashboard-alertas'],
    queryFn: proService.obtenerAlertas,
    enabled: canSeeInteligencia,
    staleTime: 60_000,
  })

  const presupuestosQuery = useQuery({
    queryKey: ['dashboard-presupuestos'],
    queryFn: () => proService.obtenerPresupuestos(),
    enabled: canSeeInteligencia,
    staleTime: 60_000,
  })

  const stats = useMemo(() => {
    const emitidos = vales.filter((v) => v.estadoVale === 0).length
    const autorizados = vales.filter((v) => v.estadoVale === 1).length
    const usados = vales.filter((v) => v.estadoVale === 3).length
    const facturados = vales.filter((v) => v.estadoVale === 3 && v.codigoFactura != null).length
    const anulados = vales.filter((v) => v.estadoVale === 4).length
    const sinFactura = vales.filter((v) => v.estadoVale === 3 && v.codigoFactura == null).length
    const gastoUsado = vales
      .filter((v) => v.estadoVale === 3 && v.importe != null)
      .reduce((acc, v) => acc + Number(v.importe || 0), 0)
    const totalGalones = vales
      .filter((v) => v.estadoVale !== 4)
      .reduce((acc, v) => acc + Number(v.cantidadConsumida ?? v.cantidadEmitida ?? 0), 0)
    const activos = Math.max(1, vales.length - anulados)
    const tasaCierre = Math.round((usados / activos) * 100)
    const ticketPromedio = usados > 0 ? gastoUsado / usados : 0

    return {
      total: vales.length,
      emitidos,
      autorizados,
      usados,
      facturados,
      anulados,
      sinFactura,
      gastoUsado,
      totalGalones,
      activos,
      tasaCierre,
      ticketPromedio,
    }
  }, [vales])

  // Serie viva para el gráfico de pulso de consumo (por mes o últimos registros)
  const pulsoChartData = useMemo(() => {
    const porMes = new Map<string, { label: string; orden: number; importe: number; vales: number }>()
    for (const v of vales) {
      if (v.estadoVale === 4) continue
      const dt = new Date(v.fechaEmision)
      if (Number.isNaN(dt.getTime())) continue
      const y = dt.getFullYear()
      const m = dt.getMonth()
      const key = `${y}-${String(m + 1).padStart(2, '0')}`
      const monto = Number(v.importe ?? v.cantidadEmitida * v.precio)
      const prev = porMes.get(key)
      if (prev) {
        prev.importe = Number((prev.importe + monto).toFixed(2))
        prev.vales += 1
      } else {
        porMes.set(key, {
          label: `${MESES_CORTOS[m] ?? `M${m + 1}`}`,
          orden: y * 100 + m,
          importe: Number(monto.toFixed(2)),
          vales: 1,
        })
      }
    }
    const meses = Array.from(porMes.values()).sort((a, b) => a.orden - b.orden)
    if (meses.length >= 2) {
      return meses.slice(-6)
    }

    // Si todos los vales pertenecen a un solo mes, graficar evolución por vale reciente
    return vales
      .filter((v) => v.estadoVale !== 4)
      .slice(-7)
      .map((v) => ({
        label: v.codigoVale.slice(-4),
        orden: 0,
        importe: Number((v.importe ?? v.cantidadEmitida * v.precio).toFixed(2)),
        vales: 1,
      }))
  }, [vales])

  // Índice de Salud Operativa (0-100) para el anillo SVG estilo Apple Watch
  const healthMetrics = useMemo(() => {
    if (canSeeInteligencia && alertasQuery.data) {
      const { totalAlertas, severidadAlta, severidadMedia } = alertasQuery.data
      const score =
        totalAlertas === 0
          ? 98
          : Math.max(35, Math.min(96, 100 - severidadAlta * 14 - severidadMedia * 6))
      const tone =
        score >= 82
          ? { stroke: '#10B981', badge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300', label: 'Control óptimo' }
          : score >= 62
            ? { stroke: '#F59E0B', badge: 'bg-amber-500/12 text-amber-700 dark:text-amber-300', label: 'Atención sugerida' }
            : { stroke: '#F43F5E', badge: 'bg-rose-500/12 text-rose-700 dark:text-rose-300', label: 'Riesgo detectado' }
      return {
        score,
        subtitle:
          totalAlertas === 0
            ? 'Sin anomalías activas'
            : `${totalAlertas} alerta${totalAlertas === 1 ? '' : 's'} en radar`,
        detail:
          severidadAlta > 0
            ? `${severidadAlta} alta · ${severidadMedia} media`
            : 'Auditoría continua activa',
        ...tone,
      }
    }

    const score = Math.max(20, Math.min(100, stats.tasaCierre || 85))
    return {
      score,
      subtitle: `${stats.usados} de ${stats.activos} cerrados`,
      detail: `${stats.emitidos + stats.autorizados} en curso`,
      stroke: '#EA580C',
      badge: 'bg-orange-500/12 text-orange-700 dark:text-orange-300',
      label: 'Ritmo operativo',
    }
  }, [canSeeInteligencia, alertasQuery.data, stats])

  const topPresupuestos = useMemo(() => {
    return [...(presupuestosQuery.data ?? [])]
      .sort((a, b) => b.porcentajeUso - a.porcentajeUso)
      .slice(0, 3)
  }, [presupuestosQuery.data])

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

  const jumpToStageFilter = (filter: EstadoFilter) => {
    setEstadoFilter(filter)
    tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const ringRadius = 44
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference - (healthMetrics.score / 100) * ringCircumference

  const pipelineStages = [
    {
      step: '01',
      label: 'Emitidos',
      count: stats.emitidos,
      pct: Math.round((stats.emitidos / stats.activos) * 100),
      filter: '0' as EstadoFilter,
      bar: 'from-amber-400 to-amber-500',
      dot: 'bg-amber-500',
      hint: 'Esperando Jefe',
    },
    {
      step: '02',
      label: 'Autorizados',
      count: stats.autorizados,
      pct: Math.round((stats.autorizados / stats.activos) * 100),
      filter: '1' as EstadoFilter,
      bar: 'from-sky-400 to-sky-500',
      dot: 'bg-sky-500',
      hint: 'Listos con QR',
    },
    {
      step: '03',
      label: 'Despachados',
      count: stats.usados,
      pct: Math.round((stats.usados / stats.activos) * 100),
      filter: '3' as EstadoFilter,
      bar: 'from-teal-400 to-teal-500',
      dot: 'bg-teal-500',
      hint: 'Con ticket',
    },
    {
      step: '04',
      label: 'Facturados',
      count: stats.facturados,
      pct: stats.usados > 0 ? Math.round((stats.facturados / stats.usados) * 100) : 0,
      filter: '3' as EstadoFilter,
      bar: 'from-orange-500 to-orange-600',
      dot: 'bg-orange-500',
      hint: `${stats.sinFactura} pendientes`,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Personalized Executive Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="energy-surface relative overflow-hidden rounded-[26px] p-5 text-white shadow-xl sm:p-7"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-orange-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-52 w-52 rounded-full bg-amber-500/15 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-orange-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                <Sparkles className="h-3.5 w-3.5" />
                {roleMeta.label}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                En vivo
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

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/6 px-4 py-2.5 text-xs backdrop-blur-md">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Consumo cerrado
              </div>
              <div className="mt-0.5 text-base font-extrabold tabular-nums text-orange-300">
                {moneda(stats.gastoUsado)}
              </div>
            </div>

            <div className="hidden rounded-2xl border border-white/10 bg-white/6 px-4 py-2.5 text-xs backdrop-blur-md sm:block">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Volumen activo
              </div>
              <div className="mt-0.5 text-base font-extrabold tabular-nums text-white">
                {numero(stats.totalGalones)} gal
              </div>
            </div>

            <Button size="lg" onClick={() => navigate(roleMeta.ctaPath)}>
              <span>{roleMeta.ctaLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>

            <button
              type="button"
              onClick={() => navigate('/perfil')}
              title="Mi perfil"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-white/15 bg-white/8 text-slate-200 transition hover:bg-white/16 hover:text-white"
            >
              <UserCircle2 className="h-5 w-5" />
            </button>
          </div>
        </div>
      </motion.section>

      {/* Bento KPI Row */}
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

      {/* LIVE EXECUTIVE BENTO INTELLIGENCE SHOWCASE */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Widget A: Flujo Interactivo del Ciclo del Vale */}
        <GlassCard className="xl:col-span-5">
          <PanelHeader
            title="Flujo vivo del ciclo"
            subtitle="Haz clic en una etapa para filtrar la tabla en tiempo real"
            action={
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/12 px-2.5 py-1 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                <Activity className="h-3 w-3" /> {stats.tasaCierre}% cierre
              </span>
            }
          />

          <div className="grid grid-cols-2 gap-2.5">
            {pipelineStages.map((stage, idx) => (
              <motion.button
                key={stage.step}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, duration: 0.28 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => jumpToStageFilter(stage.filter)}
                className={cn(
                  'group cursor-pointer rounded-2xl border p-3.5 text-left transition-all',
                  estadoFilter === stage.filter && stage.step !== '04'
                    ? 'border-orange-500 bg-orange-500/[0.06] shadow-sm'
                    : 'border-slate-200/75 bg-[#F8F7F4]/80 hover:border-orange-400/50 hover:bg-white dark:border-white/8 dark:bg-[#1C202B]/70 dark:hover:bg-[#1C202B]',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <span className={cn('h-2 w-2 rounded-full', stage.dot)} />
                    {stage.step} · {stage.label}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-orange-500 dark:text-slate-600" />
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {stage.count}
                  </span>
                  <span className="text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    {stage.pct}%
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(stage.count > 0 ? 10 : 0, Math.min(100, stage.pct))}%` }}
                    transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                    className={cn('h-full rounded-full bg-gradient-to-r', stage.bar)}
                  />
                </div>
                <div className="mt-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                  {stage.hint}
                </div>
              </motion.button>
            ))}
          </div>
        </GlassCard>

        {/* Widget B: Anillo SVG de Salud Operativa & Radar Antifraude */}
        <GlassCard className="flex flex-col justify-between xl:col-span-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                {canSeeInteligencia ? 'Escudo Antifraude' : 'Salud Operativa'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {canSeeInteligencia ? 'Índice de control en vivo' : 'Tasa de abastecimiento'}
              </p>
            </div>
            <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', healthMetrics.badge)}>
              {healthMetrics.label}
            </span>
          </div>

          <div className="my-3 flex flex-col items-center justify-center">
            <div className="relative flex h-28 w-28 items-center justify-center">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 108 108">
                <circle
                  cx="54"
                  cy="54"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  className="text-slate-200/80 dark:text-slate-800"
                />
                <motion.circle
                  cx="54"
                  cy="54"
                  r={ringRadius}
                  fill="none"
                  stroke={healthMetrics.stroke}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  initial={{ strokeDashoffset: ringCircumference }}
                  animate={{ strokeDashoffset: ringOffset }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {healthMetrics.score}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  / 100 pts
                </span>
              </div>
            </div>

            <div className="mt-1 text-center">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {healthMetrics.subtitle}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {healthMetrics.detail}
              </div>
            </div>
          </div>

          <Button
            size="sm"
            variant="secondary"
            className="w-full"
            onClick={() => navigate(canSeeInteligencia ? '/antifraude' : roleMeta.ctaPath)}
          >
            {canSeeInteligencia ? (
              <>
                {alertasQuery.data?.totalAlertas ? (
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-500" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                )}
                Abrir Radar Antifraude
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                {roleMeta.ctaLabel}
              </>
            )}
          </Button>
        </GlassCard>

        {/* Widget C: Pulso de Consumo en Tiempo Real (AreaChart) */}
        <GlassCard className="flex flex-col justify-between xl:col-span-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                Pulso de consumo
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Evolución del importe en combustible (S/)
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/12 px-2.5 py-0.5 text-[10px] font-bold text-orange-600 dark:text-orange-400">
              <TrendingUp className="h-3 w-3" /> Prom. {moneda(stats.ticketPromedio)}
            </span>
          </div>

          <div className="my-2 h-36 w-full">
            {pulsoChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400 dark:border-white/10">
                Sin consumos registrados aún
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={pulsoChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashOrangeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#EA580C" stopOpacity={0.38} />
                      <stop offset="100%" stopColor="#EA580C" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: theme === 'dark' ? '#94A3B8' : '#64748B' }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: 'none',
                      backgroundColor: theme === 'dark' ? '#14171F' : '#FFFFFF',
                      boxShadow: '0 12px 30px rgba(0,0,0,0.16)',
                      fontSize: '11px',
                    }}
                    formatter={(value: unknown) => [moneda(Number(value ?? 0)), 'Importe']}
                  />
                  <Area
                    type="monotone"
                    dataKey="importe"
                    stroke="#EA580C"
                    strokeWidth={2.5}
                    fill="url(#dashOrangeGrad)"
                    dot={{ r: 3, fill: '#EA580C', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#F97316', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/70 bg-[#F8F7F4]/80 px-3 py-2 text-[11px] dark:border-white/8 dark:bg-[#1C202B]/70">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <Receipt className="h-3.5 w-3.5 text-orange-500" />
              <strong>{stats.facturados}</strong> vales facturados ·{' '}
              <strong>{stats.sinFactura}</strong> por liquidar
            </span>
            {canAccess('gastos') && (
              <button
                type="button"
                onClick={() => navigate('/gastos')}
                className="cursor-pointer font-bold text-orange-600 hover:underline dark:text-orange-400"
              >
                Analítica →
              </button>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Accesos Rápidos (Role-Aware) & Semáforo Presupuestal / Políticas */}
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
          {canSeeInteligencia && topPresupuestos.length > 0 ? (
            <>
              <PanelHeader
                title="Semáforo presupuestal"
                subtitle="Centros de costo con mayor ejecución del mes"
                action={
                  <button
                    type="button"
                    onClick={() => navigate('/antifraude')}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-orange-600 hover:underline dark:text-orange-400"
                  >
                    <Wallet className="h-3.5 w-3.5" /> Ver todos
                  </button>
                }
              />
              <div className="space-y-3">
                {topPresupuestos.map((p) => {
                  const pct = Math.min(100, Math.round(p.porcentajeUso))
                  const barTone =
                    p.semaforo === 'ROJO'
                      ? 'from-rose-500 to-rose-600'
                      : p.semaforo === 'AMBAR'
                        ? 'from-amber-400 to-amber-500'
                        : 'from-teal-500 to-emerald-500'
                  const badgeTone =
                    p.semaforo === 'ROJO'
                      ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                      : p.semaforo === 'AMBAR'
                        ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                        : 'bg-teal-500/12 text-teal-700 dark:text-teal-300'
                  return (
                    <div
                      key={p.codCentroCosto}
                      className="rounded-2xl border border-slate-200/70 bg-[#F8F7F4]/80 p-3.5 dark:border-white/8 dark:bg-[#1C202B]/65"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {p.descripcion}
                          </div>
                          <div className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                            {moneda(p.gastoActual)} / {moneda(p.presupuestoMensual)}
                          </div>
                        </div>
                        <span className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold tabular-nums', badgeTone)}>
                          {p.porcentajeUso.toFixed(0)}% · {p.semaforo}
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(p.gastoActual > 0 ? 5 : 0, pct)}%` }}
                          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                          className={cn('h-full rounded-full bg-gradient-to-r', barTone)}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="mt-4 rounded-2xl border border-orange-500/20 bg-orange-500/[0.06] px-3.5 py-2.5 text-[11px] text-slate-600 dark:text-slate-300">
                <strong className="text-orange-700 dark:text-orange-300">Tip rápido:</strong> Abre el{' '}
                <strong>Copiloto 360</strong> en la esquina inferior derecha para consultar alertas,
                grifos más económicos o rendimiento de flota al instante.
              </div>
            </>
          ) : (
            <>
              <PanelHeader
                title="Políticas operativas"
                subtitle="Reglas vigentes que garantizan el control de cada abastecimiento"
              />
              <div className="space-y-3 text-xs">
                {[
                  {
                    step: '1',
                    title: 'Chofer emite y firma (Estado 0)',
                    text: 'Un grifo y un combustible por vale, con GPS, tarifa automática y firma manuscrita.',
                  },
                  {
                    step: '2',
                    title: 'Jefe de Área autoriza (Estado 1)',
                    text: 'Bloquea auto-autorizaciones; solo un Jefe o Admin aprueba con firma digital.',
                  },
                  {
                    step: '3',
                    title: 'Operador escanea QR y cierra (Estado 3)',
                    text: 'Escanea el QR antifraude, registra odómetro y foto del surtidor con ticket oficial.',
                  },
                  {
                    step: '4',
                    title: 'Contador liquida factura',
                    text: 'Agrupa vales usados del mismo grifo y exporta reportes ejecutivos PDF y Excel.',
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
            </>
          )}
        </GlassCard>
      </div>

      {/* Tabla de Vales en Tiempo Real */}
      <div ref={tableRef}>
        <GlassCard>
          <PanelHeader
            title="Historial reciente de vales"
            subtitle="Haz clic en cualquier fila para inspeccionar su trazabilidad completa, firmas y código QR"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    exportarExcel('Logistica360_Vales', [
                      {
                        nombre: 'Vales',
                        filas: filteredVales.map((v) => ({
                          Codigo: v.codigoVale,
                          Estado: v.estadoVale,
                          Suministro: v.idSuministro,
                          Proveedor_RUC: v.codProveedor,
                          Contrato: v.nroContrato || 'S/C',
                          Chofer_DNI: v.codTrabajador,
                          Jefe_DNI: v.usuarioAutoriza || '',
                          Galones_Emitidos: v.cantidadEmitida,
                          Galones_Consumidos: v.cantidadConsumida ?? '',
                          Importe_Soles: v.importe ?? Number((v.cantidadEmitida * v.precio).toFixed(2)),
                          Ticket: v.ticket || '',
                          Factura: v.codigoFactura ?? '',
                          Odometro_km: v.kilometraje ?? '',
                          Emision: v.fechaEmision,
                        })),
                      },
                    ])
                    notify('Archivo Excel descargado correctamente', 'success')
                  }}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  Excel
                </Button>
                <Button variant="secondary" size="sm" onClick={() => refetch()} loading={isFetching}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Actualizar
                </Button>
              </div>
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
      </div>

      <ValeDrawer vale={selectedVale} onClose={() => setSelectedVale(null)} />
    </div>
  )
}
