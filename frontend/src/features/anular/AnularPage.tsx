import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Ban, RefreshCw } from 'lucide-react'
import { useInvalidateVales, useVales } from '@/hooks/useVales'
import { valesService } from '@/services/valesService'
import { useToast } from '@/app/ToastContext'
import type { AnularValeResponse } from '@/types/vale'
import {
  Button,
  ConfirmModal,
  EmptyState,
  EstadoBadge,
  GlassCard,
  InfoRuleBox,
  PanelHeader,
  ResultBanner,
} from '@/components/ui/Primitives'
import { fechaHora, numero } from '@/lib/formatters'

const MOTIVOS_RAPIDOS = [
  'Vehículo en mantenimiento preventivo',
  'Recorrido operativo cancelado',
  'Error en datos de emisión',
]

export function AnularPage() {
  const { notify } = useToast()
  const invalidateVales = useInvalidateVales()
  const { data: vales = [], isLoading, isFetching, refetch } = useVales()

  const anulables = vales.filter(
    (v) => (v.estadoVale === 0 || v.estadoVale === 1) && v.estado && v.codigoFactura == null,
  )

  const [codigoVale, setCodigoVale] = useState('')
  const [motivo, setMotivo] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [resultado, setResultado] = useState<AnularValeResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: valesService.anularVale,
    onSuccess: (resp) => {
      setConfirmOpen(false)
      setErrorMsg(null)
      setResultado(resp)
      setCodigoVale('')
      setMotivo('')
      invalidateVales()
      notify(`Vale ${resp.codigoVale} anulado correctamente`, 'info')
    },
    onError: (err: Error) => {
      setConfirmOpen(false)
      setResultado(null)
      setErrorMsg(err.message)
      notify(err.message, 'error')
    },
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!codigoVale.trim() || !motivo.trim()) return
    setConfirmOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-7">
          <PanelHeader
            title="Solicitud de anulación"
            subtitle="Permite cancelar únicamente vales no atendidos (Emitidos o Autorizados)"
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Código del vale <span className="text-rose-500">*</span>
              </label>
              <input
                required
                maxLength={10}
                value={codigoVale}
                onChange={(e) => setCodigoVale(e.target.value)}
                placeholder="Ej. 2026110001 o selecciona de la tabla"
                className="apple-input font-mono font-bold tabular-nums"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Motivo de la anulación <span className="text-rose-500">*</span>
              </label>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {MOTIVOS_RAPIDOS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setMotivo(item)}
                    className="cursor-pointer rounded-full border border-slate-200/80 bg-[#F8F7F4] px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:text-rose-300"
                  >
                    + {item}
                  </button>
                ))}
              </div>
              <textarea
                required
                rows={3}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Describe el motivo obligatorio de anulación..."
                className="apple-input"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                type="submit"
                variant="danger"
                disabled={!codigoVale.trim() || !motivo.trim()}
                loading={mutation.isPending}
              >
                <Ban className="h-4 w-4" />
                Anular vale
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setCodigoVale('')
                  setMotivo('')
                  setResultado(null)
                  setErrorMsg(null)
                }}
              >
                Limpiar
              </Button>
            </div>
          </form>

          {errorMsg && (
            <ResultBanner status="error" title="No se pudo anular el vale" message={errorMsg} />
          )}

          {resultado && (
            <ResultBanner
              status="success"
              title={`Vale ${resultado.codigoVale} anulado (Estado 4)`}
              message={resultado.mensaje}
              details={[
                { label: 'Estado Actual', value: `4 · ${resultado.descripcionEstado}` },
                { label: 'Fecha Anulación', value: fechaHora(resultado.fechaAnulacion) },
                { label: 'Motivo', value: resultado.observacionAnulacion },
              ]}
            />
          )}
        </GlassCard>

        <GlassCard className="lg:col-span-5">
          <PanelHeader title="Política de anulación" />
          <InfoRuleBox
            title="Condiciones de Anulación"
            tone="rose"
            rules={[
              'Únicamente vales en estado 0 (EMITIDO) o 1 (AUTORIZADO) pueden anularse.',
              'Los vales en estado 3 (USADO), facturados o ya anulados serán rechazados.',
              'La anulación es permanente (pasa a estado 4 — ANULADO) y conserva auditoría.',
              'Se registra obligatoriamente el motivo y la fecha exacta de cancelación.',
            ]}
          />
        </GlassCard>
      </div>

      {/* Tabla candidatos */}
      <GlassCard>
        <PanelHeader
          title="Vales elegibles para anulación"
          subtitle={`${anulables.length} vale(s) en estado 0 o 1 sin consumo`}
          action={
            <Button variant="secondary" size="sm" onClick={() => refetch()} loading={isFetching}>
              <RefreshCw className="h-3.5 w-3.5" />
              Actualizar
            </Button>
          }
        />

        {isLoading ? (
          <div className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        ) : anulables.length === 0 ? (
          <EmptyState
            icon={Ban}
            title="Sin vales candidatos a anular"
            description="No hay vales en estado 0 (Emitido) o 1 (Autorizado) disponibles actualmente."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/75 dark:border-white/10">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Proveedor</th>
                  <th className="px-4 py-3">Combustible</th>
                  <th className="px-4 py-3 text-right">Galones</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
                {anulables.map((v) => (
                  <tr
                    key={v.codigoVale}
                    className={
                      codigoVale === v.codigoVale
                        ? 'bg-rose-500/8'
                        : 'hover:bg-orange-500/[0.04] dark:hover:bg-white/[0.03]'
                    }
                  >
                    <td className="px-4 py-3 font-mono font-bold tabular-nums">{v.codigoVale}</td>
                    <td className="px-4 py-3">
                      <EstadoBadge estado={v.estadoVale} />
                    </td>
                    <td className="px-4 py-3 tabular-nums">{v.codProveedor}</td>
                    <td className="px-4 py-3">{v.idSuministro}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {numero(v.cantidadEmitida)} gal
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant={codigoVale === v.codigoVale ? 'danger' : 'secondary'}
                        onClick={() => setCodigoVale(v.codigoVale)}
                      >
                        {codigoVale === v.codigoVale ? 'Seleccionado' : 'Seleccionar'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      <ConfirmModal
        open={confirmOpen}
        title="Anular vale permanentemente"
        message={`¿Confirmas anular el vale ${codigoVale}?`}
        detail={`Motivo: ${motivo}. El estado cambiará a 4 (ANULADO).`}
        confirmLabel="Sí, anular vale"
        tone="danger"
        loading={mutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() =>
          mutation.mutate({
            codigoVale: codigoVale.trim(),
            observacionAnulacion: motivo.trim(),
          })
        }
      />
    </div>
  )
}
