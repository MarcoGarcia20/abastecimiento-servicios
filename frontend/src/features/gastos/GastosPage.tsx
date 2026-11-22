import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3, Droplets, Fuel, Receipt, RefreshCw } from 'lucide-react'
import { valesService } from '@/services/valesService'
import { useTheme } from '@/app/ThemeContext'
import {
  AnimatedNumber,
  Button,
  EmptyState,
  GlassCard,
  PanelHeader,
  ResultBanner,
} from '@/components/ui/Primitives'
import { MESES_CORTOS, MESES_LARGOS, moneda, numero } from '@/lib/formatters'

export function GastosPage() {
  const { isDark } = useTheme()
  const currentYear = new Date().getFullYear()
  const [anio, setAnio] = useState(currentYear)
  const [mes, setMes] = useState<number | null>(null)

  const query = useQuery({
    queryKey: ['gastos', anio, mes],
    queryFn: async () => {
      const [anual, mensual, suministros] = await Promise.all([
        valesService.consultarGastosAnuales(anio),
        valesService.consultarGastosMensuales(anio),
        valesService.consultarGastosPorSuministro(anio, mes),
      ])
      return { anual, mensual, suministros }
    },
  })

  const anual = query.data?.anual
  const mensual = query.data?.mensual ?? []
  const suministros = query.data?.suministros ?? []

  const totalPeriodo = useMemo(
    () => suministros.reduce((s, x) => s + Number(x.importeTotal || 0), 0),
    [suministros],
  )
  const galonesPeriodo = useMemo(
    () => suministros.reduce((s, x) => s + Number(x.galonesConsumidos || 0), 0),
    [suministros],
  )
  const valesPeriodo = useMemo(
    () => suministros.reduce((s, x) => s + Number(x.cantidadVales || 0), 0),
    [suministros],
  )

  const chartData = useMemo(
    () =>
      MESES_CORTOS.map((label, idx) => {
        const m = mensual.find((x) => x.mes === idx + 1)
        return {
          mesNumero: idx + 1,
          mesNombre: label,
          importe: Number(m?.importeTotal || 0),
          galones: Number(m?.galonesConsumidos || 0),
          vales: Number(m?.cantidadVales || 0),
        }
      }),
    [mensual],
  )

  const filasMeses = mes ? mensual.filter((x) => x.mes === mes) : mensual

  return (
    <div className="space-y-6">
      {/* Barra de filtros */}
      <GlassCard>
        <PanelHeader
          title="Filtros de analítica de consumo"
          subtitle="Resumen consolidado de vales atendidos por período y combustible"
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => query.refetch()}
              loading={query.isFetching}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Actualizar
            </Button>
          }
        />

        <div className="flex flex-wrap items-end gap-4">
          <div className="w-36">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Año
            </label>
            <input
              type="number"
              min={2000}
              max={2100}
              value={anio}
              onChange={(e) => setAnio(Number(e.target.value) || currentYear)}
              className="apple-input tabular-nums"
            />
          </div>

          <div className="w-56">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mes (Opcional)
            </label>
            <select
              value={mes ?? ''}
              onChange={(e) => setMes(e.target.value ? Number(e.target.value) : null)}
              className="apple-input"
            >
              <option value="">Todo el año ({anio})</option>
              {MESES_LARGOS.map((nombre, i) => (
                <option key={nombre} value={i + 1}>
                  {i + 1} — {nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {query.isError && (
          <ResultBanner
            status="error"
            title="Error al consultar gastos"
            message={(query.error as Error).message}
          />
        )}
      </GlassCard>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: mes ? `Gasto ${MESES_LARGOS[mes - 1]}` : `Gasto ${anio}`,
            val: totalPeriodo,
            fmt: moneda,
            icon: Receipt,
            color: 'bg-blue-500/12 text-[#0071E3] dark:text-[#38BDF8]',
          },
          {
            label: 'Galones Usados',
            val: galonesPeriodo,
            fmt: (v: number) => `${numero(v)} gal`,
            icon: Droplets,
            color: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
          },
          {
            label: 'Vales Usados',
            val: valesPeriodo,
            fmt: (v: number) => String(Math.round(v)),
            icon: Fuel,
            color: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300',
          },
          {
            label: `Total Anual ${anio}`,
            val: Number(anual?.importeTotal || 0),
            fmt: moneda,
            icon: BarChart3,
            color: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
          },
        ].map((kpi) => {
          const Icon = kpi.icon
          return (
            <GlassCard key={kpi.label} hoverLift className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {kpi.label}
                  </span>
                  <div className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    <AnimatedNumber value={kpi.val} format={kpi.fmt} />
                  </div>
                </div>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${kpi.color}`}>
                  <Icon className="h-5 w-5" />
                </span>
              </div>
            </GlassCard>
          )
        })}
      </div>

      {/* Gráfico Recharts Ancho Completo */}
      <GlassCard>
        <PanelHeader
          title={`Evolución mensual de gasto (${anio})`}
          subtitle="Pasa el cursor sobre cada barra para ver importe, galones y vales"
        />

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="barCupertino" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0A84FF" />
                  <stop offset="100%" stopColor="#4F46E5" />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.07)'}
              />
              <XAxis
                dataKey="mesNombre"
                tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `S/${v}`}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,113,227,0.05)' }}
                contentStyle={{
                  borderRadius: '14px',
                  border: isDark
                    ? '1px solid rgba(255,255,255,0.12)'
                    : '1px solid rgba(15,23,42,0.08)',
                  backgroundColor: isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.94)',
                  color: isDark ? '#f8fafc' : '#0f172a',
                  fontSize: '12px',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                }}
                formatter={(value: unknown, name: unknown) => [
                  name === 'importe' ? moneda(Number(value)) : `${numero(Number(value))} gal`,
                  name === 'importe' ? 'Importe' : 'Galones',
                ]}
              />
              <Bar dataKey="importe" fill="url(#barCupertino)" radius={[8, 8, 2, 2]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Tablas Desglose lado a lado sin recorte */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard>
          <PanelHeader
            title="Desglose por combustible"
            subtitle={mes ? `${MESES_LARGOS[mes - 1]} ${anio}` : `Año completo ${anio}`}
          />

          {suministros.length === 0 ? (
            <EmptyState
              icon={Fuel}
              title="Sin consumos registrados"
              description="No hay vales usados en el período consultado."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/70 dark:border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Suministro</th>
                    <th className="px-4 py-3 text-right">Vales</th>
                    <th className="px-4 py-3 text-right">Galones</th>
                    <th className="px-4 py-3 text-right">Gasto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
                  {suministros.map((s) => (
                    <tr key={s.idSuministro ?? 'all'}>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {s.idSuministro}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{s.cantidadVales}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {numero(s.galonesConsumidos)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-[#0071E3] dark:text-[#38BDF8]">
                        {moneda(s.importeTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <PanelHeader
            title="Detalle mensual"
            subtitle={mes ? `Mes ${mes} — ${anio}` : `Meses con consumo en ${anio}`}
          />

          {filasMeses.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="Sin detalle mensual"
              description="No se registraron consumos en los meses seleccionados."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/70 dark:border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Mes</th>
                    <th className="px-4 py-3 text-right">Vales</th>
                    <th className="px-4 py-3 text-right">Galones</th>
                    <th className="px-4 py-3 text-right">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
                  {filasMeses.map((x) => (
                    <tr key={x.mes ?? 0}>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {x.mes ? MESES_LARGOS[x.mes - 1] : '—'}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{x.cantidadVales}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {numero(x.galonesConsumidos)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-[#0071E3] dark:text-[#38BDF8]">
                        {moneda(x.importeTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  )
}
