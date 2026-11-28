import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, CheckCircle2, FileText, Lock, RefreshCw, ShieldCheck, UserCheck } from 'lucide-react'
import { useCatalogosMaestros, useInvalidateVales, useVales } from '@/hooks/useVales'
import { valesService } from '@/services/valesService'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import type { AutorizarValeResponse, Vale } from '@/types/vale'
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
import { fechaHora, moneda, numero } from '@/lib/formatters'

export function AutorizarPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, canAccess } = useAuth()
  const { notify } = useToast()
  const invalidateVales = useInvalidateVales()

  const { data: vales = [], isLoading, isFetching, refetch } = useVales()
  const { jefes } = useCatalogosMaestros()

  const isJefeLogueado = user?.codCargo === 'JEFE' && Boolean(user?.dni)
  const emitidos = vales.filter((v) => v.estadoVale === 0 && v.estado)

  const [selectedCodigo, setSelectedCodigo] = useState(searchParams.get('codigo') || '')
  const [dniAutorizador, setDniAutorizador] = useState(() => (isJefeLogueado ? user!.dni : ''))
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [resultado, setResultado] = useState<AutorizarValeResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const jefeOptions = (jefes.data ?? []).map((j) => ({
    value: j.codigo,
    label: `${j.nombre} (${j.codigo})`,
  }))

  useEffect(() => {
    if (isJefeLogueado && user?.dni) {
      setDniAutorizador(user.dni)
    } else if (!dniAutorizador && jefeOptions.length > 0) {
      setDniAutorizador(jefeOptions[0].value)
    }
  }, [isJefeLogueado, user?.dni, dniAutorizador, jefeOptions])

  const selectedVale: Vale | undefined = emitidos.find((v) => v.codigoVale === selectedCodigo)
  const autorizadorNombre = isJefeLogueado
    ? user?.nombreCompleto ?? ''
    : jefes.data?.find((j) => j.codigo === dniAutorizador)?.nombre ?? ''

  const mutation = useMutation({
    mutationFn: valesService.autorizarVale,
    onSuccess: (resp) => {
      setConfirmOpen(false)
      setErrorMsg(null)
      setResultado(resp)
      setSelectedCodigo('')
      invalidateVales()
      notify(`Vale ${resp.codigoVale} autorizado por Jefe DNI ${resp.usuarioAutoriza}`, 'success')
    },
    onError: (err: Error) => {
      setConfirmOpen(false)
      setResultado(null)
      setErrorMsg(err.message)
      notify(err.message, 'error')
    },
  })

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Panel de Autorización */}
        <GlassCard className="lg:col-span-7">
          <PanelHeader
            title="Aprobar vale emitido"
            subtitle="Habilita el vale de Emitido (0) a Autorizado (1) para despacho"
          />

          <div className="space-y-5">
            {/* Jefe Autorizador */}
            <div>
              <label className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                  Jefe que autoriza el vale <span className="text-rose-500">*</span>
                </span>
                {isJefeLogueado && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                    <Lock className="h-3 w-3" /> Firma activa
                  </span>
                )}
              </label>

              {isJefeLogueado ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/8 px-4 py-3 text-xs">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {user?.nombreCompleto}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Jefe de Área autenticado · DNI {user?.dni}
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
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                Cada vale recibe una firma única con el DNI del Jefe de Área responsable.
              </p>
            </div>

            {/* Vale Seleccionado */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Código del vale seleccionado <span className="text-rose-500">*</span>
              </label>
              <input
                readOnly
                value={selectedCodigo}
                placeholder="Selecciona un vale emitido de la tabla inferior"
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
                  { label: 'Jefe Autorizador', value: `DNI ${resultado.usuarioAutoriza}` },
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
                    Ver comprobante PDF
                  </Button>
                )}
              </div>
            </div>
          )}
        </GlassCard>

        {/* Reglas */}
        <GlassCard className="lg:col-span-5">
          <PanelHeader title="Control jerárquico y seguridad" />
          <InfoRuleBox
            title="Reglas de Autorización"
            tone="amber"
            rules={[
              'Solo se aprueban vales activos en estado 0 (EMITIDO).',
              'Únicamente un Jefe de Área autorizado puede aprobar la emisión del vale.',
              'Control anti-autoautorización: quien emitió el vale no puede aprobar su propia solicitud.',
              'La aprobación registra al Jefe autorizador y fecha exacta, impidiendo doble aprobación.',
            ]}
          />
        </GlassCard>
      </div>

      {/* Tabla de Emitidos */}
      <GlassCard>
        <PanelHeader
          title="Vales emitidos pendientes de autorización"
          subtitle={`${emitidos.length} vale(s) en estado 0 — EMITIDO`}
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
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
                <tr>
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

      <ConfirmModal
        open={confirmOpen}
        title="Confirmar autorización"
        message={`¿Autorizar el vale ${selectedCodigo}?`}
        detail={`Jefe autorizador: ${autorizadorNombre} (DNI ${dniAutorizador}) · Chofer emisor: DNI ${selectedVale?.codTrabajador ?? ''}`}
        confirmLabel="Sí, autorizar vale"
        loading={mutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => mutation.mutate({ codigoVale: selectedCodigo, dniAutorizador })}
      />
    </div>
  )
}
