import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  Wallet,
} from 'lucide-react'
import { proService } from '@/services/proService'
import { useTheme } from '@/app/ThemeContext'
import {
  AnimatedNumber,
  Button,
  EmptyState,
  GlassCard,
  KpiCard,
  PanelHeader,
  SegmentedControl,
} from '@/components/ui/Primitives'
import { cn, fechaHora, MESES_LARGOS, moneda, numero } from '@/lib/formatters'

type AntifraudeTab = 'alertas' | 'flota' | 'presupuestos'

export function AntifraudePage() {
  const { isDark } = useTheme()
  const [tab, setTab] = useState<AntifraudeTab>('alertas')
  const [anio, setAnio] = useState(new Date().getFullYear())
  const [mes, setMes] = useState<number | null>(null)
  const [sevFilter, setSevFilter] = useState<'TODAS' | 'ALTA' | 'MEDIA'>('TODAS')

  const alertasQuery = useQuery({
    queryKey: ['inteligencia', 'alertas'],
    queryFn: proService.obtenerAlertas,
  })

  const flotaQuery = useQuery({
    queryKey: ['inteligencia', 'flota'],
    queryFn: proService.obtenerRendimientoFlota,
  })

  const presupuestosQuery = useQuery({
    queryKey: ['inteligencia', 'presupuestos', anio, mes],
    queryFn: () => proService.obtenerPresupuestos(anio, mes),
  })

  const resumen = alertasQuery.data
  const alertasFiltradas = useMemo(() => {
    const list = resumen?.alertas ?? []
    if (sevFilter === 'TODAS') return list
    return list.filter((a) => a.severidad === sevFilter)
  }, [resumen, sevFilter])

  const flota = flotaQuery.data ?? []
  const presupuestos = presupuestosQuery.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            {
              value: 'alertas',
              label: 'Alertas antifraude',
              badge: resumen?.totalAlertas ?? 0,
            },
            {
              value: 'flota',
              label: 'Rendimiento km/gal',
              badge: flota.length,
            },
            {
              value: 'presupuestos',
              label: 'Semáforo presupuestal',
              badge: presupuestos.filter((p) => p.semaforo === 'ROJO').length,
            },
          ]}
        />

        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            alertasQuery.refetch()
            flotaQuery.refetch()
            presupuestosQuery.refetch()
          }}
          loading={alertasQuery.isFetching || flotaQuery.isFetching || presupuestosQuery.isFetching}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Recalcular análisis
        </Button>
      </div>

      {/* TAB 1: ALERTAS ANTIFRAUDE */}
      {tab === 'alertas' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Total Alertas"
              value={<AnimatedNumber value={resumen?.totalAlertas ?? 0} />}
              sub="Reglas activas en tiempo real"
              tone="orange"
              icon={ShieldAlert}
            />
            <KpiCard
              label="Severidad Alta"
              value={<AnimatedNumber value={resumen?.severidadAlta ?? 0} />}
              sub="Doble carga o sobregasto >30%"
              tone="rose"
              icon={AlertTriangle}
            />
            <KpiCard
              label="Severidad Media"
              value={<AnimatedNumber value={resumen?.severidadMedia ?? 0} />}
              sub="Vales estancados o sin contrato"
              tone="amber"
              icon={AlertTriangle}
            />
            <KpiCard
              label="Sobrecosto sin contrato"
              value={<AnimatedNumber value={resumen?.ahorroPerdidoEstimado ?? 0} format={moneda} />}
              sub="Dinero ahorrable con contrato"
              tone="teal"
              icon={TrendingDown}
            />
          </div>

          <GlassCard>
            <PanelHeader
              title="Anomalías detectadas por el motor de reglas"
              subtitle="Audita automáticamente doble abastecimiento (<24h), sobregasto >30%, compras S/C costosas y vales estancados (>48h)"
              action={
                <SegmentedControl
                  value={sevFilter}
                  onChange={setSevFilter}
                  options={[
                    { value: 'TODAS', label: 'Todas' },
                    { value: 'ALTA', label: 'Alta' },
                    { value: 'MEDIA', label: 'Media' },
                  ]}
                />
              }
            />

            {alertasQuery.isLoading ? (
              <div className="h-36 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
            ) : alertasFiltradas.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="Sin alertas en esta categoría"
                description="Todas las operaciones recientes cumplen los umbrales de control de combustible."
              />
            ) : (
              <div className="space-y-3">
                {alertasFiltradas.map((al) => {
                  const isHigh = al.severidad === 'ALTA'
                  return (
                    <div
                      key={al.id}
                      className={cn(
                        'flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center',
                        isHigh
                          ? 'border-rose-300/70 bg-rose-50/75 dark:border-rose-500/25 dark:bg-rose-500/10'
                          : 'border-amber-300/70 bg-amber-50/75 dark:border-amber-500/25 dark:bg-amber-500/10',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                              isHigh
                                ? 'bg-rose-600 text-white'
                                : 'bg-amber-500 text-slate-950',
                            )}
                          >
                            {al.severidad}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                            Vale #{al.codigoVale}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            · {al.titulo}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                          {al.detalle}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
                        <div className="text-right">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Impacto est.
                          </div>
                          <div className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                            {moneda(al.montoImpacto)}
                          </div>
                        </div>
                        {al.fecha && (
                          <span className="text-[10px] tabular-nums text-slate-400">
                            {fechaHora(al.fecha)}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {/* TAB 2: RENDIMIENTO DE FLOTA KM/GAL */}
      {tab === 'flota' && (
        <div className="space-y-6">
          <GlassCard>
            <PanelHeader
              title="Ranking de eficiencia real por vehículo (km / galón)"
              subtitle="Calculado con el recorrido acumulado del odómetro frente al combustible despachado"
            />
            {flota.length === 0 ? (
              <EmptyState
                icon={Gauge}
                title="Sin lecturas de odómetro"
                description="Registra el kilometraje en la vista de Atención para calcular rendimiento real."
              />
            ) : (
              <div className="h-64 w-full sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={flota} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={isDark ? 'rgba(255,255,255,0.07)' : 'rgba(20,21,25,0.07)'}
                    />
                    <XAxis
                      dataKey="placa"
                      tick={{ fill: isDark ? '#9ca3af' : '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: isDark ? '#9ca3af' : '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v} km/g`}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '14px',
                        border: isDark
                          ? '1px solid rgba(255,255,255,0.12)'
                          : '1px solid rgba(20,21,25,0.08)',
                        backgroundColor: isDark ? 'rgba(20,23,31,0.95)' : 'rgba(255,255,255,0.96)',
                        color: isDark ? '#f8fafc' : '#141519',
                        fontSize: '12px',
                      }}
                      formatter={(val: unknown) => [`${numero(Number(val))} km/gal`, 'Rendimiento']}
                    />
                    <Bar dataKey="kmPorGalon" radius={[8, 8, 2, 2]} maxBarSize={54}>
                      {flota.map((u) => (
                        <Cell
                          key={u.codigoUnidad}
                          fill={
                            u.estadoEficiencia === 'OPTIMO'
                              ? '#0D9488'
                              : u.estadoEficiencia === 'MODERADO'
                                ? '#F59E0B'
                                : '#E11D48'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </GlassCard>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {flota.map((u) => (
              <GlassCard key={u.codigoUnidad} hoverLift>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white dark:bg-white dark:text-slate-900">
                        {u.placa}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {u.tipoVehiculo}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      {u.descripcion}
                    </h3>
                  </div>

                  <span
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider',
                      u.estadoEficiencia === 'OPTIMO' &&
                        'bg-teal-500/15 text-teal-700 dark:text-teal-300',
                      u.estadoEficiencia === 'MODERADO' &&
                        'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                      u.estadoEficiencia === 'REVISAR' &&
                        'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                      u.estadoEficiencia === 'SIN_DATOS' &&
                        'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
                    )}
                  >
                    {u.estadoEficiencia}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/85 p-3 text-xs dark:border-white/10 dark:bg-[#1C202B]/70">
                  <div>
                    <div className="text-[10px] text-slate-400">Rendimiento</div>
                    <div className="mt-0.5 font-extrabold tabular-nums text-orange-600 dark:text-orange-400">
                      {numero(u.kmPorGalon)} km/g
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Odómetro actual</div>
                    <div className="mt-0.5 font-bold tabular-nums text-slate-900 dark:text-white">
                      {u.kmActual != null ? `${numero(u.kmActual)} km` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Consumo total</div>
                    <div className="mt-0.5 font-bold tabular-nums text-slate-900 dark:text-white">
                      {numero(u.totalGalones)} gal
                    </div>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SEMÁFORO PRESUPUESTAL */}
      {tab === 'presupuestos' && (
        <GlassCard>
          <PanelHeader
            title="Semáforo presupuestal por Centro de Costo"
            subtitle="Verde (<75%), Ámbar (75–90%) y Rojo (>90% de consumo del tope asignado)"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={2000}
                  max={2100}
                  value={anio}
                  onChange={(e) => setAnio(Number(e.target.value) || 2026)}
                  className="apple-input !min-h-[36px] !w-24 !py-1 text-xs tabular-nums"
                />
                <select
                  value={mes ?? ''}
                  onChange={(e) => setMes(e.target.value ? Number(e.target.value) : null)}
                  className="apple-input !h-[36px] !min-h-[36px] !w-44 !py-1 text-xs"
                >
                  <option value="">Acumulado {anio}</option>
                  {MESES_LARGOS.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            }
          />

          <div className="space-y-3">
            {presupuestos.map((p) => {
              const barPct = Math.min(100, Math.max(0, Number(p.porcentajeUso || 0)))
              return (
                <div
                  key={p.codCentroCosto}
                  className="rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/80 p-4 dark:border-white/10 dark:bg-[#1C202B]/65"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Wallet className="h-3.5 w-3.5 text-orange-500" />
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {p.codCentroCosto}
                        </span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-bold',
                            p.semaforo === 'VERDE' &&
                              'bg-teal-500/15 text-teal-700 dark:text-teal-300',
                            p.semaforo === 'AMBAR' &&
                              'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                            p.semaforo === 'ROJO' &&
                              'bg-rose-500/15 text-rose-700 dark:text-rose-300',
                          )}
                        >
                          {p.semaforo} · {p.porcentajeUso}%
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-300">
                        {p.descripcion}
                      </p>
                    </div>

                    <div className="text-right text-xs">
                      <div className="font-bold tabular-nums text-slate-900 dark:text-white">
                        {moneda(p.gastoActual)} / {moneda(p.presupuestoMensual)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {p.disponible >= 0
                          ? `Disponible: ${moneda(p.disponible)}`
                          : `Excedido: ${moneda(Math.abs(p.disponible))}`}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      style={{ width: `${barPct}%` }}
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        p.semaforo === 'VERDE' && 'bg-teal-500',
                        p.semaforo === 'AMBAR' && 'bg-amber-500',
                        p.semaforo === 'ROJO' && 'bg-rose-500',
                      )}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </GlassCard>
      )}
    </div>
  )
}
