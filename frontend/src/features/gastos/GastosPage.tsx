import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  BarChart3,
  Droplets,
  FileDown,
  FileSpreadsheet,
  Fuel,
  MapPin,
  Receipt,
  RefreshCw,
  Sparkles,
  Truck,
} from 'lucide-react'
import { valesService } from '@/services/valesService'
import { proService } from '@/services/proService'
import { useTheme } from '@/app/ThemeContext'
import { useToast } from '@/app/ToastContext'
import { exportarExcel } from '@/lib/excelExport'
import { GrifosMap } from '@/components/map/GrifosMap'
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

const DONUT_COLORS = ['#EA580C', '#0D9488', '#F59E0B', '#0284C7', '#7C3AED']

export function GastosPage() {
  const { isDark } = useTheme()
  const { notify } = useToast()
  const currentYear = new Date().getFullYear()
  const [anio, setAnio] = useState(currentYear)
  const [mes, setMes] = useState<number | null>(null)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  const query = useQuery({
    queryKey: ['gastos', anio, mes],
    queryFn: async () => {
      const [anual, mensual, suministros, avanzada, grifos] = await Promise.all([
        valesService.consultarGastosAnuales(anio),
        valesService.consultarGastosMensuales(anio),
        valesService.consultarGastosPorSuministro(anio, mes),
        proService.obtenerAnaliticaAvanzada(anio, mes),
        proService.listarGrifosMapa(),
      ])
      return { anual, mensual, suministros, avanzada, grifos }
    },
  })

  const anual = query.data?.anual
  const mensual = query.data?.mensual ?? []
  const suministros = query.data?.suministros ?? []
  const avanzada = query.data?.avanzada
  const grifos = query.data?.grifos ?? []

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

  const donutData = useMemo(
    () =>
      suministros.map((s) => ({
        name: s.idSuministro || 'Otro',
        value: Number(s.importeTotal || 0),
        galones: Number(s.galonesConsumidos || 0),
      })),
    [suministros],
  )

  const filasMeses = mes ? mensual.filter((x) => x.mes === mes) : mensual

  const handleExportExcel = () => {
    exportarExcel(`Logistica360_Gastos_${anio}${mes ? `_${String(mes).padStart(2, '0')}` : ''}`, [
      {
        nombre: 'Por Combustible',
        filas: suministros.map((s) => ({
          Suministro: s.idSuministro || '',
          Vales: s.cantidadVales,
          Galones: Number(s.galonesConsumidos || 0),
          Importe_Soles: Number(s.importeTotal || 0),
        })),
      },
      {
        nombre: 'Evolucion Mensual',
        filas: mensual.map((m) => ({
          Mes: m.mes ? MESES_LARGOS[m.mes - 1] : '',
          Vales: m.cantidadVales,
          Galones: Number(m.galonesConsumidos || 0),
          Importe_Soles: Number(m.importeTotal || 0),
        })),
      },
      {
        nombre: 'Top Unidades',
        filas: (avanzada?.topUnidades ?? []).map((u) => ({
          Placa: u.placa,
          Vehiculo: u.descripcion,
          Tipo: u.tipo_vehiculo,
          Vales: u.vales,
          Galones: Number(u.galones || 0),
          Importe_Soles: Number(u.importe || 0),
        })),
      },
    ])
    notify('Reporte Excel (.xlsx) descargado con 3 hojas', 'success')
  }

  const handleDownloadExecutivePdf = async () => {
    setDownloadingPdf(true)
    try {
      const blob = await proService.descargarReporteEjecutivoPdf(anio, mes)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Reporte_Ejecutivo_Logistica360_${anio}${mes ? `_${String(mes).padStart(2, '0')}` : ''}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 3000)
      notify('Reporte Gerencial PDF descargado', 'success')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo generar el PDF ejecutivo', 'error')
    } finally {
      setDownloadingPdf(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Barra de filtros + Exportaciones */}
      <GlassCard>
        <PanelHeader
          title="Filtros y exportación ejecutiva"
          subtitle="Resumen consolidado de vales atendidos por período, combustible, unidad y grifo"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleExportExcel}>
                <FileSpreadsheet className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                Excel (.xlsx)
              </Button>
              <Button
                size="sm"
                onClick={handleDownloadExecutivePdf}
                loading={downloadingPdf}
              >
                <FileDown className="h-3.5 w-3.5" />
                Reporte PDF
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => query.refetch()}
                loading={query.isFetching}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Actualizar
              </Button>
            </div>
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

      {/* KPIs ejecutivos incluyendo Ahorro por Contratos */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
          label="Ahorro Contratos"
          value={<AnimatedNumber value={Number(avanzada?.ahorroContratos || 0)} format={moneda} />}
          sub="Vs. precio lista"
          tone="teal"
          icon={Sparkles}
        />
        <KpiCard
          label={`Total Anual ${anio}`}
          value={<AnimatedNumber value={Number(anual?.importeTotal || 0)} format={moneda} />}
          tone="amber"
          icon={BarChart3}
        />
      </div>

      {/* Gráfico Barras Mensual */}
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

      {/* Dona de Combustibles + Ranking Top Unidades */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-5">
          <PanelHeader
            title="Participación por combustible"
            subtitle="Distribución porcentual del gasto ejecutado"
          />
          {donutData.length === 0 ? (
            <EmptyState
              icon={Fuel}
              title="Sin datos"
              description="No hay consumos registrados en el período."
            />
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={4}
                    >
                      {donutData.map((entry, idx) => (
                        <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '14px',
                        backgroundColor: isDark ? 'rgba(20,23,31,0.95)' : 'rgba(255,255,255,0.96)',
                        color: isDark ? '#f8fafc' : '#141519',
                        fontSize: '12px',
                      }}
                      formatter={(val: unknown) => [moneda(Number(val)), 'Gasto']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-3 text-xs">
                {donutData.map((d, idx) => (
                  <div key={d.name} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                    />
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {d.name}:
                    </span>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">
                      {moneda(d.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </GlassCard>

        <GlassCard className="lg:col-span-7">
          <PanelHeader
            title="Ranking de unidades móviles con mayor consumo"
            subtitle="Consolidado de galones e importe por vehículo"
          />
          {(avanzada?.topUnidades ?? []).length === 0 ? (
            <EmptyState
              icon={Truck}
              title="Sin consumos por unidad"
              description="No se registran despachos cerrados para este período."
            />
          ) : (
            <div className="space-y-3">
              {(avanzada?.topUnidades ?? []).map((u, idx) => {
                const maxImp = Math.max(
                  1,
                  ...(avanzada?.topUnidades ?? []).map((x) => Number(x.importe || 0)),
                )
                const pct = (Number(u.importe || 0) / maxImp) * 100
                return (
                  <div
                    key={u.codigo}
                    className="rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/85 p-3.5 dark:border-white/10 dark:bg-[#1C202B]/70"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500/15 font-bold text-orange-700 dark:text-orange-300">
                          {idx + 1}
                        </span>
                        <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-white dark:text-slate-900">
                          {u.placa}
                        </span>
                        <span className="truncate font-semibold text-slate-900 dark:text-white">
                          {u.descripcion}
                        </span>
                      </div>
                      <span className="shrink-0 font-bold tabular-nums text-orange-600 dark:text-orange-400">
                        {moneda(u.importe)}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500"
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{u.tipo_vehiculo}</span>
                      <span className="tabular-nums">
                        {u.vales} vales · {numero(u.galones)} gal
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Mapa Interactivo de Consumo por Grifo */}
      <GlassCard>
        <PanelHeader
          title="Mapa de concentración de gasto por grifo"
          subtitle="El tamaño de cada burbuja representa el monto total despachado en cada estación de servicio"
          action={
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/12 px-3 py-1 text-[11px] font-semibold text-orange-700 dark:text-orange-300">
              <MapPin className="h-3.5 w-3.5" />
              Región Piura
            </span>
          }
        />
        <GrifosMap grifos={grifos} mode="analytics" heightClass="h-72 sm:h-80" />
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
