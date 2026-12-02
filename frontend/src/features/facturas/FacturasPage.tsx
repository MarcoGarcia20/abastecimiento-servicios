import { useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Check, FileSpreadsheet, Receipt, RefreshCw, Search, Trash2, Unlink } from 'lucide-react'
import { useInvalidateVales, usePendientesFactura } from '@/hooks/useVales'
import { valesService } from '@/services/valesService'
import { useToast } from '@/app/ToastContext'
import { exportarExcel } from '@/lib/excelExport'
import type { AsociarFacturaResponse, Vale } from '@/types/vale'
import {
  Button,
  ConfirmModal,
  EmptyState,
  EstadoBadge,
  GlassCard,
  InfoRuleBox,
  PanelHeader,
  ResultBanner,
  SegmentedControl,
} from '@/components/ui/Primitives'
import { cn, moneda, numero } from '@/lib/formatters'

type FacturaTab = 'asociar' | 'consultar'

export function FacturasPage() {
  const { notify } = useToast()
  const invalidateVales = useInvalidateVales()
  const queryClient = useQueryClient()

  const { data: pendientes = [], isLoading, isFetching, refetch } = usePendientesFactura()

  const [tab, setTab] = useState<FacturaTab>('asociar')
  const [codigoFactura, setCodigoFactura] = useState('')
  const [selectedSet, setSelectedSet] = useState<Set<string>>(new Set())
  const [confirmAsociar, setConfirmAsociar] = useState(false)
  const [resAsociacion, setResAsociacion] = useState<AsociarFacturaResponse | null>(null)
  const [errAsociacion, setErrAsociacion] = useState<string | null>(null)

  // Consulta de factura
  const [busquedaFactura, setBusquedaFactura] = useState('')
  const [facturaConsultada, setFacturaConsultada] = useState<number | null>(null)
  const [valesFactura, setValesFactura] = useState<Vale[]>([])
  const [buscando, setBuscando] = useState(false)
  const [errBusqueda, setErrBusqueda] = useState<string | null>(null)
  const [valeADesasociar, setValeADesasociar] = useState<string | null>(null)

  const selectedVales = useMemo(
    () => pendientes.filter((v) => selectedSet.has(v.codigoVale)),
    [pendientes, selectedSet],
  )

  const proveedorActivo = selectedVales[0]?.codProveedor ?? null
  const totalSeleccionado = selectedVales.reduce((acc, v) => acc + Number(v.importe || 0), 0)

  const toggleVale = (vale: Vale) => {
    setResAsociacion(null)
    setErrAsociacion(null)
    setSelectedSet((prev) => {
      const next = new Set(prev)
      if (next.has(vale.codigoVale)) {
        next.delete(vale.codigoVale)
        return next
      }
      if (proveedorActivo && vale.codProveedor !== proveedorActivo) {
        notify(
          'Regla de facturación: solo puedes agrupar vales del mismo proveedor en una factura.',
          'error',
        )
        return prev
      }
      next.add(vale.codigoVale)
      return next
    })
  }

  const buscarPorFactura = async (nroFactura: number) => {
    setBuscando(true)
    setErrBusqueda(null)
    try {
      const res = await valesService.listarPorFactura(nroFactura)
      setFacturaConsultada(nroFactura)
      setValesFactura(res)
    } catch (err) {
      setFacturaConsultada(nroFactura)
      setValesFactura([])
      setErrBusqueda(err instanceof Error ? err.message : 'Error consultando factura')
    } finally {
      setBuscando(false)
    }
  }

  const asociarMutation = useMutation({
    mutationFn: async () => {
      const nroFactura = Number(codigoFactura)
      const existentes = await valesService.listarPorFactura(nroFactura)
      if (
        existentes.length > 0 &&
        proveedorActivo &&
        existentes.some((v) => v.codProveedor !== proveedorActivo)
      ) {
        throw new Error(
          `La factura N° ${nroFactura} ya tiene vales registrados de otro proveedor distinto a ${proveedorActivo}.`,
        )
      }
      return valesService.asociarFactura({
        codigoFactura: nroFactura,
        codigosVales: Array.from(selectedSet),
      })
    },
    onSuccess: async (resp) => {
      setConfirmAsociar(false)
      setErrAsociacion(null)
      setResAsociacion(resp)
      setSelectedSet(new Set())
      invalidateVales()
      queryClient.invalidateQueries({ queryKey: ['vales', 'pendientes-factura'] })
      notify(resp.mensaje, 'success')
      setBusquedaFactura(String(resp.codigoFactura))
      await buscarPorFactura(resp.codigoFactura)
    },
    onError: (err: Error) => {
      setConfirmAsociar(false)
      setResAsociacion(null)
      setErrAsociacion(err.message)
      notify(err.message, 'error')
    },
  })

  const desasociarMutation = useMutation({
    mutationFn: (codigoVale: string) => valesService.desasociarFactura(codigoVale),
    onSuccess: async (_, codigoVale) => {
      setValeADesasociar(null)
      invalidateVales()
      queryClient.invalidateQueries({ queryKey: ['vales', 'pendientes-factura'] })
      notify(`Factura desasociada del vale ${codigoVale}`, 'info')
      if (facturaConsultada != null) {
        await buscarPorFactura(facturaConsultada)
      }
    },
    onError: (err: Error) => {
      setValeADesasociar(null)
      notify(err.message, 'error')
    },
  })

  const numeroFacturaValido =
    Number.isInteger(Number(codigoFactura)) &&
    Number(codigoFactura) >= 1 &&
    Number(codigoFactura) <= 2147483647

  const handleSubmitAsociar = (e: FormEvent) => {
    e.preventDefault()
    if (!numeroFacturaValido || selectedVales.length === 0) return
    setConfirmAsociar(true)
  }

  const handleSubmitBuscar = (e: FormEvent) => {
    e.preventDefault()
    const n = Number(busquedaFactura)
    if (!Number.isInteger(n) || n < 1) return
    buscarPorFactura(n)
  }

  return (
    <div className="space-y-6 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            { value: 'asociar', label: 'Asociar factura a vales', badge: pendientes.length },
            { value: 'consultar', label: 'Consultar / Desasociar factura' },
          ]}
        />
      </div>

      {tab === 'asociar' ? (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <GlassCard className="lg:col-span-7">
              <PanelHeader
                title="Liquidación de factura comercial"
                subtitle="Agrupa uno o más vales atendidos del mismo proveedor"
              />

              <form onSubmit={handleSubmitAsociar} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    N° de Factura Comercial <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={2147483647}
                    step={1}
                    required
                    value={codigoFactura}
                    onChange={(e) => setCodigoFactura(e.target.value)}
                    placeholder="Ej. 2001"
                    className="apple-input tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/85 p-4 text-xs sm:grid-cols-3 dark:border-white/10 dark:bg-[#1C202B]/70">
                  <div>
                    <span className="text-slate-400">Vales seleccionados</span>
                    <div className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                      {selectedVales.length}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Proveedor (RUC)</span>
                    <div className="mt-0.5 text-sm font-bold tabular-nums text-slate-800 dark:text-slate-200">
                      {proveedorActivo || 'Ninguno'}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Importe Total</span>
                    <div className="mt-0.5 text-lg font-bold tabular-nums text-orange-600 dark:text-orange-400">
                      {moneda(totalSeleccionado)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    type="submit"
                    disabled={!numeroFacturaValido || selectedVales.length === 0}
                    loading={asociarMutation.isPending}
                  >
                    <Receipt className="h-4 w-4" />
                    Asociar factura
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={selectedVales.length === 0}
                    onClick={() => setSelectedSet(new Set())}
                  >
                    Limpiar selección
                  </Button>
                </div>
              </form>

              {errAsociacion && (
                <ResultBanner
                  status="error"
                  title="No se pudo asociar la factura"
                  message={errAsociacion}
                />
              )}
              {resAsociacion && (
                <ResultBanner
                  status="success"
                  title={`Factura N° ${resAsociacion.codigoFactura} asociada`}
                  message={resAsociacion.mensaje}
                  details={[
                    { label: 'Vales', value: String(resAsociacion.cantidadVales) },
                    { label: 'Total Liquidado', value: moneda(resAsociacion.montoTotalFacturado) },
                  ]}
                />
              )}
            </GlassCard>

            <GlassCard className="lg:col-span-5">
              <PanelHeader title="Condiciones de liquidación" />
              <InfoRuleBox
                title="Reglas de Facturación"
                tone="blue"
                rules={[
                  'Solo aparecen vales activos en estado 3 (USADO) sin factura asociada.',
                  'Al seleccionar el primer vale, el sistema filtra visualmente otros proveedores para evitar errores.',
                  'Todos los vales agrupados en una factura deben pertenecer al mismo grifo (RUC).',
                  'Puedes desasociar una factura en la pestaña "Consultar / Desasociar" sin eliminar el vale.',
                ]}
              />
            </GlassCard>
          </div>

          {/* Tabla Pendientes de Factura */}
          <GlassCard>
            <PanelHeader
              title="Vales usados pendientes de facturación"
              subtitle={`${pendientes.length} vale(s) listos para liquidar`}
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pendientes.length === 0}
                    onClick={() => {
                      exportarExcel('Logistica360_Pendientes_Factura', [
                        {
                          nombre: 'Pendientes Factura',
                          filas: pendientes.map((v) => ({
                            Codigo: v.codigoVale,
                            Ticket: v.ticket || '',
                            Proveedor_RUC: v.codProveedor,
                            Combustible: v.idSuministro,
                            Galones_Usados: v.cantidadConsumida ?? 0,
                            Precio_Real: v.precioReal ?? v.precio,
                            Importe_Soles: v.importe ?? 0,
                          })),
                        },
                      ])
                      notify('Excel de pendientes de facturación descargado', 'success')
                    }}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    Exportar Excel
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => refetch()} loading={isFetching}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Actualizar
                  </Button>
                </div>
              }
            />

            {isLoading ? (
              <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
            ) : pendientes.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="Sin vales pendientes de factura"
                description="Todos los vales en estado 3 (USADO) ya cuentan con factura asociada."
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200/75 dark:border-white/10">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Sel.</th>
                      <th className="px-4 py-3">Código</th>
                      <th className="px-4 py-3">Ticket Sistema</th>
                      <th className="px-4 py-3">Proveedor (RUC)</th>
                      <th className="px-4 py-3">Combustible</th>
                      <th className="px-4 py-3 text-right">Consumido</th>
                      <th className="px-4 py-3 text-right">Precio</th>
                      <th className="px-4 py-3 text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
                    {pendientes.map((v) => {
                      const checked = selectedSet.has(v.codigoVale)
                      const otroProveedor =
                        proveedorActivo !== null && v.codProveedor !== proveedorActivo
                      return (
                        <tr
                          key={v.codigoVale}
                          onClick={() => !otroProveedor && toggleVale(v)}
                          className={cn(
                            'transition-colors',
                            otroProveedor
                              ? 'cursor-not-allowed opacity-45'
                              : 'cursor-pointer hover:bg-orange-500/[0.05]',
                            checked && 'bg-orange-500/10',
                          )}
                        >
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                'flex h-5 w-5 items-center justify-center rounded-md border transition',
                                checked
                                  ? 'border-orange-600 bg-orange-600 text-white'
                                  : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800',
                              )}
                            >
                              {checked && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                            {v.codigoVale}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                            {v.ticket || '—'}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {v.codProveedor}
                            {otroProveedor && (
                              <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                Otro grifo
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">{v.idSuministro}</td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {numero(v.cantidadConsumida)} gal
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">{moneda(v.precioReal)}</td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                            {moneda(v.importe)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        </>
      ) : (
        /* TAB CONSULTAR Y DESASOCIAR */
        <GlassCard>
          <PanelHeader
            title="Consultar y desasociar factura comercial"
            subtitle="Ingresa el número de factura para revisar sus vales o retirar una asociación"
          />

          <form onSubmit={handleSubmitBuscar} className="mb-6 flex flex-wrap gap-3">
            <div className="relative min-w-[200px] max-w-sm flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="number"
                min={1}
                required
                value={busquedaFactura}
                onChange={(e) => setBusquedaFactura(e.target.value)}
                placeholder="Ej. 1055"
                className="apple-input pl-9 tabular-nums"
              />
            </div>
            <Button type="submit" loading={buscando}>
              <Search className="h-4 w-4" />
              Buscar factura
            </Button>
          </form>

          {errBusqueda && (
            <ResultBanner status="error" title="Error en la consulta" message={errBusqueda} />
          )}

          {facturaConsultada !== null && !buscando && valesFactura.length === 0 && !errBusqueda && (
            <EmptyState
              icon={Unlink}
              title={`Sin vales asociados a la factura N° ${facturaConsultada}`}
              description="No existen vales vinculados a este número de factura actualmente."
            />
          )}

          {valesFactura.length > 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/85 p-4 text-xs sm:grid-cols-4 dark:border-white/10 dark:bg-[#1C202B]/70">
                <div>
                  <span className="text-slate-400">Factura</span>
                  <div className="mt-0.5 text-sm font-bold tabular-nums">N° {facturaConsultada}</div>
                </div>
                <div>
                  <span className="text-slate-400">Proveedor</span>
                  <div className="mt-0.5 font-bold tabular-nums">{valesFactura[0]?.codProveedor}</div>
                </div>
                <div>
                  <span className="text-slate-400">Vales Asociados</span>
                  <div className="mt-0.5 text-sm font-bold tabular-nums">{valesFactura.length}</div>
                </div>
                <div>
                  <span className="text-slate-400">Total Liquidado</span>
                  <div className="mt-0.5 text-sm font-bold tabular-nums text-orange-600 dark:text-orange-400">
                    {moneda(valesFactura.reduce((s, x) => s + Number(x.importe || 0), 0))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200/75 dark:border-white/10">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Código</th>
                      <th className="px-4 py-3">Ticket</th>
                      <th className="px-4 py-3 text-right">Galones</th>
                      <th className="px-4 py-3 text-right">Importe</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
                    {valesFactura.map((v) => (
                      <tr key={v.codigoVale}>
                        <td className="px-4 py-3 font-mono font-bold tabular-nums">{v.codigoVale}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-teal-700 dark:text-teal-300">
                          {v.ticket || '—'}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {numero(v.cantidadConsumida)} gal
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {moneda(v.importe)}
                        </td>
                        <td className="px-4 py-3">
                          <EstadoBadge estado={v.estadoVale} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setValeADesasociar(v.codigoVale)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Desasociar
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </GlassCard>
      )}

      {/* Dock Flotante sincronizado con sidebar colapsable */}
      <AnimatePresence>
        {tab === 'asociar' && selectedVales.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="fixed bottom-4 left-1/2 z-40 flex w-[94%] max-w-2xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur-2xl sm:bottom-5 sm:px-5 sm:py-3.5 lg:left-[calc(50%+var(--sidebar-width,256px)/2)] dark:border-white/15 dark:bg-[#14171F]/95"
          >
            <div className="flex items-center gap-3 text-xs">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 font-bold text-white tabular-nums shadow-sm">
                {selectedVales.length}
              </span>
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">
                  {selectedVales.length} vale(s) · RUC {proveedorActivo}
                </div>
                <div className="text-[11px] font-bold tabular-nums text-orange-600 dark:text-orange-400">
                  Total: {moneda(totalSeleccionado)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setSelectedSet(new Set())}>
                Quitar
              </Button>
              <Button
                size="sm"
                disabled={!numeroFacturaValido}
                onClick={() => setConfirmAsociar(true)}
              >
                {numeroFacturaValido
                  ? `Asociar a Factura #${codigoFactura}`
                  : 'Ingresa N° de Factura arriba'}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={confirmAsociar}
        title="Asociar factura comercial"
        message={`¿Asociar ${selectedVales.length} vale(s) a la Factura N° ${codigoFactura}?`}
        detail={`Proveedor: ${proveedorActivo ?? ''} · Importe total: ${moneda(totalSeleccionado)}`}
        confirmLabel="Sí, asociar factura"
        loading={asociarMutation.isPending}
        onCancel={() => setConfirmAsociar(false)}
        onConfirm={() => asociarMutation.mutate()}
      />

      <ConfirmModal
        open={valeADesasociar !== null}
        title="Desasociar factura"
        message={`¿Retirar la factura del vale ${valeADesasociar ?? ''}?`}
        detail="El vale volverá a quedar pendiente de facturación en estado 3 (USADO) sin eliminarse."
        confirmLabel="Sí, desasociar"
        tone="danger"
        loading={desasociarMutation.isPending}
        onCancel={() => setValeADesasociar(null)}
        onConfirm={() => valeADesasociar && desasociarMutation.mutate(valeADesasociar)}
      />
    </div>
  )
}
