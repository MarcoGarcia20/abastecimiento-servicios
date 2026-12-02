import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  CheckCircle2,
  Fingerprint,
  Fuel,
  Gauge,
  Loader2,
  MapPin,
  PenTool,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { proService } from '@/services/proService'
import { BrandMark } from '@/components/ui/BrandMark'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { EstadoBadge, GlassCard } from '@/components/ui/Primitives'
import { fechaDetallada, moneda, numero } from '@/lib/formatters'

export function VerificarPublicPage() {
  const { codigo = '' } = useParams()

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public', 'verificar', codigo],
    queryFn: () => proService.verificarPublico(codigo),
    enabled: Boolean(codigo),
  })

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6">
      {/* Topbar */}
      <header className="mx-auto mb-6 flex max-w-2xl items-center justify-between gap-3">
        <Link to="/">
          <BrandMark size="sm" subtitle="Verificación Oficial" />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-orange-400/60 hover:text-orange-600 dark:border-white/10 dark:bg-[#14171F] dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Ir al sistema
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-2xl">
        {isLoading ? (
          <GlassCard className="flex flex-col items-center justify-center py-16 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
            <p className="mt-3 text-xs font-medium text-slate-500">
              Consultando autenticidad del vale #{codigo}...
            </p>
          </GlassCard>
        ) : isError || !data ? (
          <GlassCard className="text-center">
            <ShieldAlert className="mx-auto h-12 w-12 text-rose-500" />
            <h1 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
              Error de verificación
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              No se pudo conectar con el servicio de validación en este momento.
            </p>
          </GlassCard>
        ) : !data.autentico ? (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <GlassCard className="border-rose-300/60 text-center dark:border-rose-500/30">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <ShieldAlert className="h-8 w-8" />
              </div>
              <span className="mt-4 inline-flex rounded-full bg-rose-500/12 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Documento no válido
              </span>
              <h1 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
                Vale #{data.codigoVale || codigo} no encontrado
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{data.mensaje}</p>
            </GlassCard>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="space-y-5"
          >
            {/* Sello Oficial */}
            <div className="energy-surface relative overflow-hidden rounded-[26px] p-6 text-white shadow-2xl">
              <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-teal-500/25 blur-2xl" />
              <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-200">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Comprobante Auténtico Verificado
                  </span>
                  <h1 className="mt-3 font-mono text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
                    Vale #{data.codigoVale}
                  </h1>
                  <p className="mt-1 text-xs text-slate-300">{data.mensaje}</p>
                </div>
                <EstadoBadge estado={data.estadoVale} />
              </div>

              <div className="relative z-10 mt-5 flex flex-wrap items-center gap-3 border-t border-white/15 pt-4 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 font-mono text-[11px] text-orange-300">
                  <Fingerprint className="h-3.5 w-3.5" />
                  Código de verificación: {data.huellaDigital}
                </span>
                {data.tieneFirmaDigital && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500/15 px-3 py-1.5 text-[11px] font-semibold text-teal-200">
                    <PenTool className="h-3.5 w-3.5" />
                    Firma digital registrada
                  </span>
                )}
              </div>
            </div>

            {/* Ficha detallada */}
            <GlassCard className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/80 p-4 dark:border-white/10 dark:bg-[#1C202B]/70">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <MapPin className="h-3.5 w-3.5 text-orange-500" />
                    Estación de Servicio (Grifo)
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    {data.proveedorNombre}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    RUC {data.codProveedor} · Contrato {data.nroContrato}
                  </div>
                  {data.proveedorDireccion && (
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {data.proveedorDireccion}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/80 p-4 dark:border-white/10 dark:bg-[#1C202B]/70">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <Fuel className="h-3.5 w-3.5 text-teal-500" />
                    Combustible y Volumen
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    {data.suministroNombre}
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400">Autorizado: </span>
                      <strong className="tabular-nums">{numero(data.cantidadEmitida)} gal</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Consumido: </span>
                      <strong className="tabular-nums">
                        {data.cantidadConsumida != null
                          ? `${numero(data.cantidadConsumida)} gal`
                          : 'Pendiente'}
                      </strong>
                    </div>
                  </div>
                  <div className="mt-1.5 text-sm font-extrabold tabular-nums text-orange-600 dark:text-orange-400">
                    {data.importe != null
                      ? `Importe final: ${moneda(data.importe)}`
                      : `Estimado: ${moneda((data.cantidadEmitida || 0) * (data.precio || 0))}`}
                  </div>
                </div>
              </div>

              {/* Trazabilidad */}
              <div className="grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-4 text-xs sm:grid-cols-3 dark:border-white/10">
                <div>
                  <span className="text-slate-400">Emisión</span>
                  <div className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                    {fechaDetallada(data.fechaEmision)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Autorización</span>
                  <div className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                    {data.fechaAutorizacion ? fechaDetallada(data.fechaAutorizacion) : 'Pendiente'}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Despacho / Ticket</span>
                  <div className="mt-0.5 font-mono font-semibold text-teal-700 dark:text-teal-300">
                    {data.ticket || 'Pendiente'}
                  </div>
                </div>
              </div>

              {(data.kilometraje != null || data.codigoFactura != null) && (
                <div className="flex flex-wrap items-center gap-3 border-t border-slate-200/70 pt-4 text-xs dark:border-white/10">
                  {data.kilometraje != null && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 font-semibold text-slate-700 dark:bg-[#1C202B] dark:text-slate-200">
                      <Gauge className="h-3.5 w-3.5 text-orange-500" />
                      Odómetro: {numero(data.kilometraje)} km (Unidad #{data.codigoUnidad})
                    </span>
                  )}
                  {data.codigoFactura != null && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500/12 px-3 py-1.5 font-semibold text-teal-700 dark:text-teal-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Liquidado en Factura N° {data.codigoFactura}
                    </span>
                  )}
                </div>
              )}
            </GlassCard>
          </motion.div>
        )}
      </main>
    </div>
  )
}
