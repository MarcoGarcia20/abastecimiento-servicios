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
import { BarChart3, Droplets, Fuel, Receipt, RefreshCw } from 'lucide-react'
import { valesService } from '@/services/valesService'
import { useTheme } from '@/app/ThemeContext'
import {
  AnimatedNumber,
  Button,
  EmptyState,
  GlassCard,
  KpiCard,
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
          <div className="w-32 sm:w-36">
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

          <div className="min-w-[200px] flex-1 sm:max-w-xs">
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

      {/* KPIs reciclados */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={mes ? `Gasto ${MESES_LARGOS[mes - 1]}` : `Gasto ${anio}`}
          value={<AnimatedNumber value={totalPeriodo} format={moneda} />}
          tone="orange"
          icon={Receipt}
        />
        <KpiCard
          label="Galones Usados"
          value={<AnimatedNumber value={galonesPeriodo} format={(v) => `${numero(v)} gal`} />}
          tone="teal"
          icon={Droplets}
        />
        <KpiCard
          label="Vales Usados"
          value={<AnimatedNumber value={valesPeriodo} format={(v) => String(Math.round(v))} />}
          tone="sky"
          icon={Fuel}
        />
        <KpiCard
          label={`Total Anual ${anio}`}
          value={<AnimatedNumber value={Number(anual?.importeTotal || 0)} format={moneda} />}
          tone="amber"
          icon={BarChart3}
        />
      </div>

      {/* Gráfico Recharts Energía & Precisión */}
      <GlassCard>
        <PanelHeader
          title={`Evolución mensual de gasto (${anio})`}
          subtitle="Pasa el cursor sobre cada barra para ver importe, galones y vales"
        />

        <div className="h-64 w-full sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="barEnergy" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FB923C" />
                  <stop offset="100%" stopColor="#EA580C" />
                </linearGradient>
                <linearGradient id="barHighlight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14B8A6" />
                  <stop offset="100%" stopColor="#0D9488" />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? 'rgba(255,255,255,0.07)' : 'rgba(20,21,25,0.07)'}
              />
              <XAxis
                dataKey="mesNombre"
                tick={{ fill: isDark ? '#9ca3af' : '#64748b', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: isDark ? '#9ca3af' : '#64748b', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `S/${v}`}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(234,88,12,0.06)' }}
                contentStyle={{
                  borderRadius: '14px',
                  border: isDark
                    ? '1px solid rgba(255,255,255,0.12)'
                    : '1px solid rgba(20,21,25,0.08)',
                  backgroundColor: isDark ? 'rgba(20,23,31,0.95)' : 'rgba(255,255,255,0.96)',
                  color: isDark ? '#f8fafc' : '#141519',
                  fontSize: '12px',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
                }}
                formatter={(value: unknown, name: unknown) => [
                  name === 'importe' ? moneda(Number(value)) : `${numero(Number(value))} gal`,
                  name === 'importe' ? 'Importe' : 'Galones',
                ]}
              />
              <Bar dataKey="importe" radius={[8, 8, 2, 2]} maxBarSize={48}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.mesNumero}
                    fill={
                      mes != null && entry.mesNumero === mes
                        ? 'url(#barHighlight)'
                        : 'url(#barEnergy)'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Tablas Desglose */}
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
            <div className="overflow-x-auto rounded-2xl border border-slate-200/75 dark:border-white/10">
              <table className="w-full min-w-[360px] text-left text-xs">
                <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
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
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-orange-600 dark:text-orange-400">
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
            <div className="overflow-x-auto rounded-2xl border border-slate-200/75 dark:border-white/10">
              <table className="w-full min-w-[360px] text-left text-xs">
                <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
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
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-orange-600 dark:text-orange-400">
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
