import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Ban,
  Camera,
  CheckCircle2,
  FileDown,
  FileText,
  Fuel,
  Gauge,
  PenTool,
  Receipt,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react'
import type { Vale } from '@/types/vale'
import { Button, EstadoBadge } from './Primitives'
import { ValeQrCard } from '@/components/qr/ValeQrCard'
import { fechaDetallada, getEstadoMeta, moneda, numero } from '@/lib/formatters'
import { valesService } from '@/services/valesService'
import { useToast } from '@/app/ToastContext'
import { useAuth } from '@/app/AuthContext'

export function ValeDrawer({
  vale,
  onClose,
}: {
  vale: Vale | null
  onClose: () => void
}) {
  const navigate = useNavigate()
  const { notify } = useToast()
  const { canAccess } = useAuth()
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  useEffect(() => {
    if (!vale) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [vale, onClose])

  const descargarPdf = async () => {
    if (!vale) return
    setDownloadingPdf(true)
    try {
      const blob = await valesService.descargarPdfBlob(vale.codigoVale)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Vale_Combustible_${vale.codigoVale}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 3000)
      notify(`PDF del vale ${vale.codigoVale} descargado`, 'success')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo descargar el PDF', 'error')
    } finally {
      setDownloadingPdf(false)
    }
  }

  return (
    <AnimatePresence>
      {vale && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#14171F]/98"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-200/70 px-5 py-4 sm:px-6 sm:py-5 dark:border-white/10">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                    Vale #{vale.codigoVale}
                  </span>
                  <EstadoBadge estado={vale.estadoVale} />
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {getEstadoMeta(vale.estadoVale).descripcion}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                aria-label="Cerrar panel"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
              {/* Tarjeta resumen importe (Energía & Precisión) */}
              <div className="energy-surface relative overflow-hidden rounded-2xl p-5 text-white shadow-lg">
                <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-orange-500/25 blur-2xl" />
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-orange-300/90">
                      Combustible y Contrato
                    </span>
                    <div className="mt-1 text-lg font-bold">{vale.idSuministro}</div>
                    <div className="mt-0.5 text-xs text-slate-300">
                      Contrato: {vale.nroContrato || 'Sin contrato (Lista)'} · RUC {vale.codProveedor}
                    </div>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/20 text-orange-300 ring-1 ring-orange-400/30">
                    <Fuel className="h-5 w-5" />
                  </div>
                </div>

                <div className="relative z-10 mt-5 grid grid-cols-3 gap-3 border-t border-white/15 pt-4 text-xs">
                  <div>
                    <div className="text-slate-400">Autorizado</div>
                    <div className="mt-0.5 text-sm font-bold tabular-nums">
                      {numero(vale.cantidadEmitida)} gal
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Consumido</div>
                    <div className="mt-0.5 text-sm font-bold tabular-nums">
                      {vale.cantidadConsumida != null ? `${numero(vale.cantidadConsumida)} gal` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Importe Real</div>
                    <div className="mt-0.5 text-sm font-bold tabular-nums text-orange-300">
                      {vale.importe != null
                        ? moneda(vale.importe)
                        : moneda(vale.cantidadEmitida * vale.precio)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Timeline de Trazabilidad */}
              <div>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Trazabilidad del ciclo de vida
                </h3>
                <div className="space-y-3">
                  <TimelineStep
                    done
                    icon={FileText}
                    title={`1. Emitido por Chofer DNI ${vale.codTrabajador}`}
                    detail={`${fechaDetallada(vale.fechaEmision)} · Precio S/ ${numero(vale.precio)}/gal`}
                  />

                  <TimelineStep
                    done={Boolean(vale.usuarioAutoriza || vale.estadoVale >= 1)}
                    rejected={vale.estadoVale === 4 && !vale.usuarioAutoriza}
                    icon={UserCheck}
                    title={
                      vale.usuarioAutoriza
                        ? `2. Autorizado por Jefe DNI ${vale.usuarioAutoriza}`
                        : '2. Autorización de Jefe'
                    }
                    detail={
                      vale.fechaAutorizacion
                        ? fechaDetallada(vale.fechaAutorizacion)
                        : vale.estadoVale === 0
                          ? 'Esperando aprobación de un Jefe'
                          : 'No aplica'
                    }
                  />

                  {vale.estadoVale === 4 ? (
                    <TimelineStep
                      done
                      rejected
                      icon={Ban}
                      title="3. Vale Anulado"
                      detail={`${fechaDetallada(vale.fechaAnulacion)} · Motivo: ${vale.observacionAnulacion || 'Sin detalle'}`}
                    />
                  ) : (
                    <>
                      <TimelineStep
                        done={vale.estadoVale === 3}
                        icon={CheckCircle2}
                        title={
                          vale.ticket
                            ? `3. Atendido y Cerrado · Ticket ${vale.ticket}`
                            : '3. Atención en Grifo'
                        }
                        detail={
                          vale.estadoVale === 3
                            ? `${fechaDetallada(vale.fechaConsumo)} · ${numero(vale.cantidadConsumida)} gal a S/ ${numero(vale.precioReal)}`
                            : 'Pendiente de despacho'
                        }
                      />

                      <TimelineStep
                        done={vale.codigoFactura != null}
                        icon={Receipt}
                        title={
                          vale.codigoFactura != null
                            ? `4. Liquidado en Factura N° ${vale.codigoFactura}`
                            : '4. Liquidación de Factura'
                        }
                        detail={
                          vale.codigoFactura != null
                            ? 'Factura asociada correctamente'
                            : vale.estadoVale === 3
                              ? 'Listo para asociar factura comercial'
                              : 'Se habilita al estar en estado 3 (USADO)'
                        }
                      />
                    </>
                  )}
                </div>
              </div>

              {/* Observaciones / Metadata */}
              <div className="rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/80 p-4 text-xs dark:border-white/10 dark:bg-[#1C202B]/70">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400">Zonal / Localidad</span>
                    <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                      {vale.codZonal} / {vale.codLocalidad}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Centro de Costo</span>
                    <p className="mt-0.5 font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {vale.codCentrocosto}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Unidad Móvil</span>
                    <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                      Unidad #{vale.codigoUnidad}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Comprobante</span>
                    <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                      {vale.estadoComprobante ? 'Emitido' : 'Sin comprobante'}
                    </p>
                  </div>
                </div>
                {vale.kilometraje != null && (
                  <div className="mt-3 flex items-center gap-2 border-t border-slate-200/70 pt-3 text-slate-700 dark:border-white/10 dark:text-slate-200">
                    <Gauge className="h-4 w-4 text-orange-500" />
                    <span>
                      Odómetro registrado:{' '}
                      <strong className="tabular-nums">{numero(vale.kilometraje)} km</strong>
                    </span>
                  </div>
                )}
                {vale.observacion && (
                  <div className="mt-3 border-t border-slate-200/70 pt-3 dark:border-white/10">
                    <span className="text-slate-400">Observación:</span>
                    <p className="mt-0.5 text-slate-700 dark:text-slate-300">{vale.observacion}</p>
                  </div>
                )}
              </div>

              {/* Firmas Digitales (Chofer + Jefe) */}
              {(vale.firmaChofer || vale.firmaAutorizador) && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {vale.firmaChofer && (
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-white/10 dark:bg-[#1C202B]/80">
                      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <PenTool className="h-3.5 w-3.5 text-orange-500" />
                        Firma Chofer
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-2">
                        <img
                          src={vale.firmaChofer}
                          alt="Firma digital chofer"
                          className="mx-auto max-h-20 object-contain"
                        />
                      </div>
                    </div>
                  )}
                  {vale.firmaAutorizador && (
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-white/10 dark:bg-[#1C202B]/80">
                      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <PenTool className="h-3.5 w-3.5 text-teal-500" />
                        Firma Jefe
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-2">
                        <img
                          src={vale.firmaAutorizador}
                          alt="Firma digital autorizador"
                          className="mx-auto max-h-20 object-contain"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Evidencia Fotográfica del Surtidor */}
              {vale.evidenciaFoto && (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-white/10 dark:bg-[#1C202B]/80">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Camera className="h-3.5 w-3.5 text-teal-500" />
                    Evidencia fotográfica del despacho
                  </div>
                  <img
                    src={vale.evidenciaFoto}
                    alt="Evidencia del surtidor"
                    className="max-h-52 w-full rounded-xl border border-slate-200/80 object-cover dark:border-white/10"
                  />
                </div>
              )}

              {/* Código QR Verificable */}
              <ValeQrCard codigoVale={vale.codigoVale} compact />
            </div>

            {/* Footer Acciones Rápidas (filtradas por permiso del rol activo) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 px-5 py-4 sm:px-6 dark:border-white/10">
              <Button variant="secondary" size="sm" onClick={descargarPdf} loading={downloadingPdf}>
                <FileDown className="h-4 w-4" />
                Descargar PDF
              </Button>

              <div className="flex flex-wrap gap-2">
                {vale.estadoVale === 0 && canAccess('autorizar') && (
                  <Button
                    size="sm"
                    onClick={() => {
                      onClose()
                      navigate(`/autorizar?codigo=${vale.codigoVale}`)
                    }}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Ir a Autorizar
                  </Button>
                )}
                {vale.estadoVale === 1 && canAccess('atencion') && (
                  <Button
                    size="sm"
                    onClick={() => {
                      onClose()
                      navigate(`/atencion?codigo=${vale.codigoVale}`)
                    }}
                  >
                    <Fuel className="h-4 w-4" />
                    Registrar Atención
                  </Button>
                )}
                {vale.estadoVale === 3 && vale.codigoFactura == null && canAccess('facturas') && (
                  <Button
                    size="sm"
                    onClick={() => {
                      onClose()
                      navigate('/facturas')
                    }}
                  >
                    <Receipt className="h-4 w-4" />
                    Ir a Facturas
                  </Button>
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}

function TimelineStep({
  done,
  rejected = false,
  icon: Icon,
  title,
  detail,
}: {
  done: boolean
  rejected?: boolean
  icon: React.ComponentType<{ className?: string }>
  title: string
  detail: string
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className={
          rejected
            ? 'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400'
            : done
              ? 'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400'
              : 'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F2F0EA] text-slate-400 dark:bg-[#1C202B] dark:text-slate-500'
        }
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-slate-900 dark:text-white">{title}</p>
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{detail}</p>
      </div>
    </div>
  )
}
