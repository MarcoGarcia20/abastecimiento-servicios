import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Lock,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { useCatalogosMaestros, useInvalidateVales, useVales } from '@/hooks/useVales'
import { valesService } from '@/services/valesService'
import { proService } from '@/services/proService'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import type { AutorizarValeResponse, Vale } from '@/types/vale'
import { SignaturePad } from '@/components/ui/SignaturePad'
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
import { cn, fechaHora, moneda, numero } from '@/lib/formatters'

export function AutorizarPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, canAccess } = useAuth()
  const { notify } = useToast()
  const invalidateVales = useInvalidateVales()

  const { data: vales = [], isLoading, isFetching, refetch } = useVales()
  const { jefes } = useCatalogosMaestros()
  const presupuestosQuery = useQuery({
    queryKey: ['inteligencia', 'presupuestos'],
    queryFn: () => proService.obtenerPresupuestos(),
  })

  const isAutorizadorLogueado =
    (user?.codCargo === 'JEFE' || user?.codCargo === 'ADMIN') && Boolean(user?.dni)
  const emitidos = vales.filter((v) => v.estadoVale === 0 && v.estado)

  const [selectedCodigo, setSelectedCodigo] = useState(searchParams.get('codigo') || '')
  const [batchSet, setBatchSet] = useState<Set<string>>(new Set())
  const [dniAutorizador, setDniAutorizador] = useState(() =>
    isAutorizadorLogueado ? user!.dni : '',
  )
  const [firmaDataUrl, setFirmaDataUrl] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmLoteOpen, setConfirmLoteOpen] = useState(false)
  const [resultado, setResultado] = useState<AutorizarValeResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const jefeOptions = (jefes.data ?? []).map((j) => ({
    value: j.codigo,
    label: `${j.nombre} (${j.codigo})`,
  }))

  useEffect(() => {
    if (isAutorizadorLogueado && user?.dni) {
      setDniAutorizador(user.dni)
    } else if (!dniAutorizador && jefeOptions.length > 0) {
      setDniAutorizador(jefeOptions[0].value)
    }
  }, [isAutorizadorLogueado, user?.dni, dniAutorizador, jefeOptions])

  const selectedVale: Vale | undefined = emitidos.find((v) => v.codigoVale === selectedCodigo)
  const autorizadorNombre = isAutorizadorLogueado
    ? user?.nombreCompleto ?? ''
    : jefes.data?.find((j) => j.codigo === dniAutorizador)?.nombre ?? ''

  const presupuestoAlerta = useMemo(() => {
    if (!selectedVale) return null
    const cc = (presupuestosQuery.data ?? []).find(
      (p) => p.codCentroCosto === selectedVale.codCentrocosto,
    )
    if (!cc) return null
    const montoVale = Number(selectedVale.cantidadEmitida) * Number(selectedVale.precio)
    const proyectado = Number(cc.gastoActual) + montoVale
    const pct =
      cc.presupuestoMensual > 0 ? Math.round((proyectado / cc.presupuestoMensual) * 1000) / 10 : 0
    if (pct >= 75) {
      return { cc, montoVale, proyectado, pct, critico: pct >= 100 }
    }
    return null
  }, [selectedVale, presupuestosQuery.data])

  const toggleBatch = (codigo: string) => {
    setBatchSet((prev) => {
      const next = new Set(prev)
      if (next.has(codigo)) next.delete(codigo)
      else next.add(codigo)
      return next
    })
  }

  const mutation = useMutation({
    mutationFn: valesService.autorizarVale,
    onSuccess: (resp) => {
      setConfirmOpen(false)
      setErrorMsg(null)
      setResultado(resp)
      setSelectedCodigo('')
      setBatchSet((prev) => {
        const next = new Set(prev)
        next.delete(resp.codigoVale)
        return next
      })
      invalidateVales()
      notify(
        `Vale ${resp.codigoVale} autorizado` + (firmaDataUrl ? ' con firma digital' : ''),
        'success',
      )
    },
    onError: (err: Error) => {
      setConfirmOpen(false)
      setResultado(null)
      setErrorMsg(err.message)
      notify(err.message, 'error')
    },
  })

  const loteMutation = useMutation({
    mutationFn: valesService.autorizarLote,
    onSuccess: (resp) => {
      setConfirmLoteOpen(false)
      setErrorMsg(null)
      setBatchSet(new Set())
      setSelectedCodigo('')
      invalidateVales()
      notify(resp.mensaje, 'success')
    },
    onError: (err: Error) => {
      setConfirmLoteOpen(false)
      setErrorMsg(err.message)
      notify(err.message, 'error')
    },
  })

  return (
    <div className="space-y-6 pb-24">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Panel de Autorización */}
        <GlassCard className="lg:col-span-7">
          <PanelHeader
            title="Aprobar vale emitido"
            subtitle="Habilita el vale de Emitido (0) a Autorizado (1) con firma manuscrita digital"
          />

          <div className="space-y-5">
            {/* Jefe Autorizador */}
            <div>
              <label className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                  Autorizador responsable <span className="text-rose-500">*</span>
                </span>
                {isAutorizadorLogueado && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                    <Lock className="h-3 w-3" /> Firma activa
                  </span>
                )}
              </label>

              {isAutorizadorLogueado ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/8 px-4 py-3 text-xs">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {user?.nombreCompleto}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {user?.nombreCargo} · DNI {user?.dni}
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Autorizador verificado
                  </span>
                </div>
              ) : jefeOptions.length > 0 ? (
                <SegmentedControl
                  value={dniAutorizador}
                  onChange={setDniAutorizador}
                  options={jefeOptions}
                />
              ) : (
                <div className="text-xs text-slate-400">Cargando jefes disponibles...</div>
              )}
            </div>

            {/* Vale Seleccionado */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Código del vale seleccionado <span className="text-rose-500">*</span>
              </label>
              <input
                readOnly
                value={selectedCodigo}
                placeholder="Selecciona un vale emitido (o marca varios para aprobación en lote)"
                className="apple-input font-mono font-bold tabular-nums"
              />
            </div>

            {selectedVale && (
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-orange-200/80 bg-orange-50/75 p-4 text-xs sm:grid-cols-4 dark:border-orange-500/20 dark:bg-orange-500/10">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Chofer Emisor</span>
                  <div className="mt-0.5 font-bold tabular-nums text-slate-900 dark:text-white">
                    DNI {selectedVale.codTrabajador}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Combustible</span>
                  <div className="mt-0.5 font-bold text-slate-900 dark:text-white">
                    {selectedVale.idSuministro}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Cantidad</span>
                  <div className="mt-0.5 font-bold tabular-nums text-slate-900 dark:text-white">
                    {numero(selectedVale.cantidadEmitida)} gal
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Monto Est.</span>
                  <div className="mt-0.5 font-bold tabular-nums text-orange-600 dark:text-orange-400">
                    {moneda(selectedVale.cantidadEmitida * selectedVale.precio)}
                  </div>
                </div>
              </div>
            )}

            {/* Alerta de Semáforo Presupuestal en vivo */}
            {presupuestoAlerta && (
              <div
                className={cn(
                  'flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs',
                  presupuestoAlerta.critico
                    ? 'border-rose-300 bg-rose-50/90 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/12 dark:text-rose-200'
                    : 'border-amber-300 bg-amber-50/90 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/12 dark:text-amber-200',
                )}
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="font-bold">
                    Aviso de presupuesto · Centro {presupuestoAlerta.cc.codCentroCosto} (
                    {presupuestoAlerta.pct}%)
                  </div>
                  <p className="mt-0.5 text-[11px] opacity-90">
                    Al aprobar este vale el consumo proyectado llegará a{' '}
                    <strong>{moneda(presupuestoAlerta.proyectado)}</strong> frente al tope de{' '}
                    <strong>{moneda(presupuestoAlerta.cc.presupuestoMensual)}</strong>.
                  </p>
                </div>
              </div>
            )}

            {/* Firma Digital Manuscrita */}
            <SignaturePad value={firmaDataUrl} onChange={setFirmaDataUrl} />

            <div className="flex flex-wrap gap-3">
              <Button
                disabled={!selectedVale || !dniAutorizador}
                onClick={() => setConfirmOpen(true)}
                loading={mutation.isPending}
              >
                <ShieldCheck className="h-4 w-4" />
                Autorizar vale
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setSelectedCodigo('')
                  setFirmaDataUrl(null)
                  setResultado(null)
                  setErrorMsg(null)
                }}
              >
                Limpiar
              </Button>
            </div>
          </div>

          {errorMsg && (
            <ResultBanner status="error" title="No se pudo autorizar" message={errorMsg} />
          )}

          {resultado && (
            <div className="space-y-3">
              <ResultBanner
                status="success"
                title={`Vale ${resultado.codigoVale} autorizado`}
                message={resultado.mensaje}
                details={[
                  { label: 'Estado Actual', value: `1 · ${resultado.descripcionEstado}` },
                  { label: 'Autorizador', value: `DNI ${resultado.usuarioAutoriza}` },
                  { label: 'Fecha Aprobación', value: fechaHora(resultado.fechaAutorizacion) },
                ]}
              />
              <div className="flex justify-end">
                {canAccess('atencion') ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate(`/atencion?codigo=${resultado.codigoVale}`)}
                  >
                    Continuar a Registrar Atención
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => navigate('/pdf')}>
                    <FileText className="h-3.5 w-3.5" />
                    Ver PDF con firma digital
                  </Button>
                )}
              </div>
            </div>
          )}
        </GlassCard>

        {/* Reglas */}
        <GlassCard className="lg:col-span-5">
          <PanelHeader title="Control jerárquico, firma y lote" />
          <InfoRuleBox
            title="Reglas de Autorización"
            tone="amber"
            rules={[
              'Solo se aprueban vales activos en estado 0 (EMITIDO).',
              'Puedes trazar tu firma manuscrita arriba y se estampará automáticamente en el PDF A4.',
              'Aprobación en lote: marca las casillas de varios vales en la tabla para autorizarlos en un solo clic.',
              'Control anti-autoautorización: quien emitió el vale no puede aprobar su propia solicitud.',
            ]}
          />
        </GlassCard>
      </div>

      {/* Tabla de Emitidos con selección en lote */}
      <GlassCard>
        <PanelHeader
          title="Vales emitidos pendientes de autorización"
          subtitle={`${emitidos.length} vale(s) en estado 0 — Marca casillas para aprobación en lote`}
          action={
            <Button variant="secondary" size="sm" onClick={() => refetch()} loading={isFetching}>
              <RefreshCw className="h-3.5 w-3.5" />
              Actualizar
            </Button>
          }
        />

        {isLoading ? (
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        ) : emitidos.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No hay vales pendientes por autorizar"
            description="Todos los vales emitidos ya fueron aprobados o procesados."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/75 dark:border-white/10">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Lote</th>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Chofer (DNI)</th>
                  <th className="px-4 py-3">Proveedor / Contrato</th>
                  <th className="px-4 py-3">Suministro</th>
                  <th className="px-4 py-3 text-right">Galones</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
                {emitidos.map((v) => {
                  const isSel = v.codigoVale === selectedCodigo
                  const checked = batchSet.has(v.codigoVale)
                  return (
                    <tr
                      key={v.codigoVale}
                      className={
                        isSel || checked
                          ? 'bg-orange-500/10'
                          : 'hover:bg-orange-500/[0.04] dark:hover:bg-white/[0.03]'
                      }
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleBatch(v.codigoVale)}
                          aria-label={`Marcar vale ${v.codigoVale} para lote`}
                          className={cn(
                            'flex h-5 w-5 cursor-pointer items-center justify-center rounded-md border transition',
                            checked
                              ? 'border-orange-600 bg-orange-600 text-white'
                              : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800',
                          )}
                        >
                          {checked && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                        </button>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        {v.codigoVale}
                      </td>
                      <td className="px-4 py-3 tabular-nums">{v.codTrabajador}</td>
                      <td className="px-4 py-3">
                        <div className="tabular-nums">{v.codProveedor}</div>
                        <div className="text-[11px] text-slate-400">{v.nroContrato || 'S/C'}</div>
                      </td>
                      <td className="px-4 py-3">{v.idSuministro}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {numero(v.cantidadEmitida)} gal
                      </td>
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

      {/* Dock Flotante Aprobación en Lote */}
      <AnimatePresence>
        {batchSet.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="fixed bottom-4 left-1/2 z-40 flex w-[94%] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur-2xl sm:bottom-5 sm:px-5 lg:left-[calc(50%+var(--sidebar-width,256px)/2)] dark:border-white/15 dark:bg-[#14171F]/95"
          >
            <div className="flex items-center gap-3 text-xs">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 font-bold text-white tabular-nums">
                {batchSet.size}
              </span>
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">
                  {batchSet.size} vale(s) listos para aprobación en lote
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {firmaDataUrl
                    ? 'Se estampará tu firma digital en todos'
                    : 'Puedes trazar tu firma arriba (opcional)'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setBatchSet(new Set())}>
                Quitar
              </Button>
              <Button
                size="sm"
                disabled={!dniAutorizador}
                onClick={() => setConfirmLoteOpen(true)}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Autorizar {batchSet.size} en lote
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={confirmOpen}
        title="Confirmar autorización"
        message={`¿Autorizar el vale ${selectedCodigo}?`}
        detail={`Autorizador: ${autorizadorNombre} (DNI ${dniAutorizador}) · Chofer emisor: DNI ${selectedVale?.codTrabajador ?? ''}${firmaDataUrl ? ' · Incluye firma manuscrita digital.' : ''}`}
        confirmLabel="Sí, autorizar vale"
        loading={mutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() =>
          mutation.mutate({
            codigoVale: selectedCodigo,
            dniAutorizador,
            firmaAutorizador: firmaDataUrl,
          })
        }
      />

      <ConfirmModal
        open={confirmLoteOpen}
        title="Confirmar aprobación en lote"
        message={`¿Autorizar simultáneamente ${batchSet.size} vale(s) emitidos?`}
        detail={`Autorizador: ${autorizadorNombre} (DNI ${dniAutorizador}) · Códigos: ${Array.from(batchSet).join(', ')}`}
        confirmLabel={`Sí, aprobar ${batchSet.size} vales`}
        loading={loteMutation.isPending}
        onCancel={() => setConfirmLoteOpen(false)}
        onConfirm={() =>
          loteMutation.mutate({
            codigosVales: Array.from(batchSet),
            dniAutorizador,
            firmaAutorizador: firmaDataUrl,
          })
        }
      />
    </div>
  )
}
