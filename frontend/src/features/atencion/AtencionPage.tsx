import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, FileText, Fuel, Lock, RefreshCw, Ticket } from 'lucide-react'
import { motion } from 'motion/react'
import { useInvalidateVales, useVales } from '@/hooks/useVales'
import { valesService } from '@/services/valesService'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import type { RegistrarAtencionResponse, Vale } from '@/types/vale'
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
import { cn, moneda, numero } from '@/lib/formatters'

export function AtencionPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { canAccess } = useAuth()
  const { notify } = useToast()
  const invalidateVales = useInvalidateVales()

  const { data: vales = [], isLoading, isFetching, refetch } = useVales()
  const autorizados = vales.filter((v) => v.estadoVale === 1 && v.estado)

  const [selectedCodigo, setSelectedCodigo] = useState(searchParams.get('codigo') || '')
  const [cantidadConsumida, setCantidadConsumida] = useState('')
  const [precioReal, setPrecioReal] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [resultado, setResultado] = useState<RegistrarAtencionResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const valeSel: Vale | undefined = autorizados.find((v) => v.codigoVale === selectedCodigo)

  useEffect(() => {
    if (valeSel) {
      setPrecioReal(Number(valeSel.precio).toFixed(2))
      setCantidadConsumida('')
    }
  }, [valeSel?.codigoVale])

  const maxGalones = Number(valeSel?.cantidadEmitida || 0)
  const cantNum = Number(cantidadConsumida || 0)
  const precioNum = Number(precioReal || 0)
  const excedeLimite = valeSel !== undefined && cantidadConsumida !== '' && cantNum > maxGalones
  const porcentajeUso =
    maxGalones > 0 ? Math.min(100, Math.max(0, (cantNum / maxGalones) * 100)) : 0
  const remanenteCierre = valeSel ? Math.max(0, maxGalones - cantNum) : 0
  const importeCalculado = cantNum > 0 && precioNum > 0 ? cantNum * precioNum : 0
  const esContrato = Boolean(valeSel?.nroContrato)

  const formValido =
    valeSel !== undefined && cantNum > 0 && cantNum <= maxGalones && precioNum > 0

  const mutation = useMutation({
    mutationFn: valesService.registrarAtencion,
    onSuccess: (resp) => {
      setConfirmOpen(false)
      setErrorMsg(null)
      setResultado(resp)
      setSelectedCodigo('')
      setCantidadConsumida('')
      setPrecioReal('')
      invalidateVales()
      notify(`Vale cerrado en 3 - USADO · Ticket ${resp.ticket}`, 'success')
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
    if (!formValido) return
    setConfirmOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Formulario Atención */}
        <GlassCard className="lg:col-span-7">
          <PanelHeader
            title="Registrar despacho real en grifo"
            subtitle="Emite automáticamente el ticket de consumo y cierra el vale como USADO"
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Vale autorizado <span className="text-rose-500">*</span>
              </label>
              <input
                readOnly
                value={selectedCodigo}
                placeholder="Selecciona un vale en estado 1 — AUTORIZADO de la tabla"
                className="apple-input font-mono font-bold tabular-nums"
              />
            </div>

            {valeSel && (
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/75 p-4 text-xs sm:grid-cols-4 dark:border-teal-500/20 dark:bg-teal-500/10">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Proveedor</span>
                  <div className="mt-0.5 font-bold tabular-nums">{valeSel.codProveedor}</div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Contrato</span>
                  <div className="mt-0.5 font-bold">{valeSel.nroContrato || 'S/C'}</div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Combustible</span>
                  <div className="mt-0.5 font-bold">{valeSel.idSuministro}</div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Autorizado por</span>
                  <div className="mt-0.5 font-bold tabular-nums">
                    Jefe {valeSel.usuarioAutoriza || 'Registrado'}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Galones reales consumidos <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step={0.01}
                  min={0.01}
                  disabled={!valeSel}
                  value={cantidadConsumida}
                  onChange={(e) => setCantidadConsumida(e.target.value)}
                  placeholder={valeSel ? `Máx. ${numero(maxGalones)}` : '0.00'}
                  className={cn(
                    'apple-input tabular-nums',
                    excedeLimite && '!border-rose-500 !ring-rose-500/20',
                  )}
                />
                {excedeLimite && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    No se puede usar más de lo autorizado ({numero(maxGalones)} gal).
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>
                    Precio real por galón (S/) <span className="text-rose-500">*</span>
                  </span>
                  {esContrato && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/12 px-2 py-0.5 text-[10px] font-semibold text-orange-700 dark:text-orange-300">
                      <Lock className="h-3 w-3" /> Contrato
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  step={0.01}
                  min={0.01}
                  disabled={!valeSel}
                  readOnly={esContrato}
                  value={precioReal}
                  onChange={(e) => setPrecioReal(e.target.value)}
                  className="apple-input tabular-nums"
                />
              </div>
            </div>

            {/* Barra de capacidad consumida vs autorizada */}
            {valeSel && (
              <div className="rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/85 p-4 dark:border-white/10 dark:bg-[#1C202B]/70">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Consumo vs. Límite autorizado
                  </span>
                  <span
                    className={cn(
                      'font-bold tabular-nums',
                      excedeLimite ? 'text-rose-600' : 'text-orange-600 dark:text-orange-400',
                    )}
                  >
                    {numero(cantNum)} / {numero(maxGalones)} gal
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${porcentajeUso}%` }}
                    transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                    className={cn(
                      'h-full rounded-full',
                      excedeLimite
                        ? 'bg-rose-500'
                        : 'bg-gradient-to-r from-orange-500 to-teal-500',
                    )}
                  />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400">Autorizados</span>
                    <div className="font-bold tabular-nums">{numero(maxGalones)} gal</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Remanente (se cierra)</span>
                    <div className="font-bold tabular-nums">{numero(remanenteCierre)} gal</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Importe Total</span>
                    <div className="font-bold tabular-nums text-teal-600 dark:text-teal-400">
                      {moneda(importeCalculado)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Ticket Automático Badge */}
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-orange-300/80 bg-orange-50/50 px-4 py-3 text-xs text-slate-600 dark:border-orange-400/25 dark:bg-orange-500/8 dark:text-slate-300">
              <Ticket className="h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400" />
              <span>
                El número de ticket (<strong className="font-mono">TCK-AAAA-NNNNN</strong>) se
                generará automáticamente al confirmar el despacho.
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={!formValido} loading={mutation.isPending}>
                <Fuel className="h-4 w-4" />
                Registrar atención y cerrar vale
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setSelectedCodigo('')
                  setCantidadConsumida('')
                  setPrecioReal('')
                  setResultado(null)
                  setErrorMsg(null)
                }}
              >
                Limpiar
              </Button>
            </div>
          </form>

          {errorMsg && (
            <ResultBanner status="error" title="Error al registrar atención" message={errorMsg} />
          )}

          {resultado && (
            <div className="space-y-3">
              <ResultBanner
                status="success"
                title="Atención completada — Estado 3 (USADO)"
                message={resultado.mensaje}
                details={[
                  { label: 'Ticket Autogenerado', value: resultado.ticket },
                  { label: 'Galones Usados', value: `${numero(resultado.cantidadConsumida)} gal` },
                  { label: 'Importe Final', value: moneda(resultado.importe) },
                ]}
              />
              <div className="flex justify-end">
                {canAccess('facturas') ? (
                  <Button size="sm" variant="secondary" onClick={() => navigate('/facturas')}>
                    Ir a Asociar Factura
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => navigate('/pdf')}>
                    <FileText className="h-3.5 w-3.5" />
                    Ver comprobante PDF
                  </Button>
                )}
              </div>
            </div>
          )}
        </GlassCard>

        <GlassCard className="lg:col-span-5">
          <PanelHeader title="Reglas del despacho en grifo" />
          <InfoRuleBox
            title="Reglas de Atención"
            tone="emerald"
            rules={[
              'Solo se atienden vales activos en estado 1 (AUTORIZADO).',
              'No se puede consumir más galones de los autorizados en el vale.',
              'Si un vale autorizó 20 galones y consumió 15, el vale se cierra definitivamente en estado 3 (USADO).',
              'El sistema autogenera el correlativo único TCK-AAAA-NNNNN.',
              'El precio proviene del contrato pactado o de la lista de precios referencial.',
            ]}
          />
        </GlassCard>
      </div>

      {/* Tabla de Vales Autorizados */}
      <GlassCard>
        <PanelHeader
          title="Vales autorizados listos para atención"
          subtitle={`${autorizados.length} vale(s) en estado 1 — AUTORIZADO`}
          action={
            <Button variant="secondary" size="sm" onClick={() => refetch()} loading={isFetching}>
              <RefreshCw className="h-3.5 w-3.5" />
              Actualizar
            </Button>
          }
        />

        {isLoading ? (
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        ) : autorizados.length === 0 ? (
          <EmptyState
            icon={Fuel}
            title="No hay vales autorizados pendientes"
            description="Cuando un Jefe autorice un vale emitido aparecerá aquí listo para despacho."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/75 dark:border-white/10">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Proveedor / Contrato</th>
                  <th className="px-4 py-3">Combustible</th>
                  <th className="px-4 py-3 text-right">Autorizados</th>
                  <th className="px-4 py-3 text-right">Precio</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
                {autorizados.map((v) => {
                  const isSel = v.codigoVale === selectedCodigo
                  return (
                    <tr
                      key={v.codigoVale}
                      className={
                        isSel
                          ? 'bg-orange-500/10'
                          : 'hover:bg-orange-500/[0.04] dark:hover:bg-white/[0.03]'
                      }
                    >
                      <td className="px-4 py-3 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {v.codigoVale}
                      </td>
                      <td className="px-4 py-3">
                        <div className="tabular-nums">{v.codProveedor}</div>
                        <div className="text-[11px] text-slate-400">{v.nroContrato || 'S/C'}</div>
                      </td>
                      <td className="px-4 py-3">{v.idSuministro}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {numero(v.cantidadEmitida)} gal
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{moneda(v.precio)}</td>
                      <td className="px-4 py-3">
                        <EstadoBadge estado={v.estadoVale} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant={isSel ? 'primary' : 'secondary'}
                          onClick={() => setSelectedCodigo(v.codigoVale)}
                        >
                          {isSel ? 'Seleccionado' : 'Seleccionar'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      <ConfirmModal
        open={confirmOpen}
        title="Registrar atención y cerrar vale"
        message={`¿Confirmas el consumo real del vale ${selectedCodigo}?`}
        detail={`Galones despachados: ${numero(cantNum)} de ${numero(maxGalones)} gal · Precio: ${moneda(precioNum)} · Importe: ${moneda(importeCalculado)}. Al confirmar pasará a 3 (USADO) con ticket automático.`}
        confirmLabel="Confirmar atención"
        loading={mutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() =>
          mutation.mutate({
            codigoVale: selectedCodigo,
            cantidadConsumida: cantNum,
            precioReal: esContrato ? undefined : precioNum,
          })
        }
      />
    </div>
  )
}
