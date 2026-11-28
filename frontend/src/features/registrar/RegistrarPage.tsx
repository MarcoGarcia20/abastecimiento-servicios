import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowRight, FilePlus2, FileText, Fuel, Lock, RotateCcw, Sparkles } from 'lucide-react'
import { catalogosService } from '@/services/catalogosService'
import { valesService } from '@/services/valesService'
import { useCatalogosMaestros, useInvalidateVales } from '@/hooks/useVales'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import type { RegistroValeResponse } from '@/types/vale'
import {
  Button,
  GlassCard,
  InfoRuleBox,
  PanelHeader,
  ResultBanner,
} from '@/components/ui/Primitives'
import { moneda, numero } from '@/lib/formatters'

export function RegistrarPage() {
  const navigate = useNavigate()
  const { user, canAccess } = useAuth()
  const { notify } = useToast()
  const invalidateVales = useInvalidateVales()
  const { zonales, proveedores, choferes, centros, unidades } = useCatalogosMaestros()

  const isChoferLogueado = user?.codCargo === 'CHOFER' && Boolean(user?.dni)

  const [codZonal, setCodZonal] = useState('')
  const [codLocalidad, setCodLocalidad] = useState('')
  const [codProveedor, setCodProveedor] = useState('')
  const [nroContrato, setNroContrato] = useState('S/C')
  const [codTrabajador, setCodTrabajador] = useState(() => (isChoferLogueado ? user!.dni : ''))
  const [idSuministro, setIdSuministro] = useState('')
  const [cantidadEmitida, setCantidadEmitida] = useState('')
  const [precio, setPrecio] = useState('')
  const [codCentrocosto, setCodCentrocosto] = useState('')
  const [codigoUnidad, setCodigoUnidad] = useState('')
  const [observacion, setObservacion] = useState('')
  const [resultado, setResultado] = useState<RegistroValeResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Mantener bloqueado el DNI del chofer conectado
  useEffect(() => {
    if (isChoferLogueado && user?.dni) {
      setCodTrabajador(user.dni)
    }
  }, [isChoferLogueado, user?.dni])

  const localidadesQuery = useQuery({
    queryKey: ['catalogos', 'localidades', codZonal],
    queryFn: () => catalogosService.listarLocalidades(codZonal),
    enabled: Boolean(codZonal),
  })

  const contratosQuery = useQuery({
    queryKey: ['catalogos', 'contratos', codProveedor],
    queryFn: () => catalogosService.listarContratos(codProveedor),
    enabled: Boolean(codProveedor),
  })

  const contratoEfectivo = codProveedor ? nroContrato || 'S/C' : 'S/C'
  const esPrecioFijoContrato = Boolean(
    codProveedor && contratoEfectivo && contratoEfectivo !== 'S/C',
  )

  const suministrosQuery = useQuery({
    queryKey: ['catalogos', 'suministros', contratoEfectivo],
    queryFn: () => catalogosService.listarSuministros(contratoEfectivo),
  })

  useEffect(() => {
    setCodLocalidad('')
  }, [codZonal])

  useEffect(() => {
    if (!codProveedor) {
      setNroContrato('S/C')
      return
    }
    const lista = contratosQuery.data ?? []
    if (lista.length > 0) {
      setNroContrato(lista[0].codigo)
    } else if (contratosQuery.isFetched) {
      setNroContrato('S/C')
    }
  }, [codProveedor, contratosQuery.data, contratosQuery.isFetched])

  useEffect(() => {
    const lista = suministrosQuery.data ?? []
    const item = lista.find((s) => s.codigo === idSuministro)
    if (item && item.precio != null) {
      setPrecio(Number(item.precio).toFixed(2))
    } else if (esPrecioFijoContrato) {
      setPrecio('')
    }
  }, [idSuministro, suministrosQuery.data, esPrecioFijoContrato])

  useEffect(() => {
    const lista = suministrosQuery.data ?? []
    if (idSuministro && lista.length > 0 && !lista.some((s) => s.codigo === idSuministro)) {
      setIdSuministro('')
    }
  }, [suministrosQuery.data, idSuministro])

  const mutation = useMutation({
    mutationFn: valesService.registrarVale,
    onSuccess: (resp) => {
      setErrorMsg(null)
      setResultado(resp)
      invalidateVales()
      notify(`Vale ${resp.codigoVale} emitido correctamente`, 'success')
    },
    onError: (err: Error) => {
      setResultado(null)
      setErrorMsg(err.message)
      notify(err.message, 'error')
    },
  })

  const limpiar = () => {
    setCodZonal('')
    setCodLocalidad('')
    setCodProveedor('')
    setNroContrato('S/C')
    setCodTrabajador(isChoferLogueado && user ? user.dni : '')
    setIdSuministro('')
    setCantidadEmitida('')
    setPrecio('')
    setCodCentrocosto('')
    setCodigoUnidad('')
    setObservacion('')
    setResultado(null)
    setErrorMsg(null)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    mutation.mutate({
      codZonal,
      codLocalidad,
      codProveedor,
      nroContrato: contratoEfectivo,
      codTrabajador,
      idSuministro,
      cantidadEmitida: Number(cantidadEmitida),
      precio: precio ? Number(precio) : undefined,
      codCentrocosto,
      codigoUnidad: Number(codigoUnidad),
      observacion: observacion.trim() || undefined,
    })
  }

  const proveedorNombre =
    proveedores.data?.find((p) => p.codigo === codProveedor)?.nombre ?? 'Grifo por seleccionar'
  const choferNombre = isChoferLogueado
    ? user?.nombreCompleto ?? 'Chofer activo'
    : choferes.data?.find((c) => c.codigo === codTrabajador)?.nombre ?? 'Chofer por seleccionar'
  const suministroObj = suministrosQuery.data?.find((s) => s.codigo === idSuministro)
  const estimado = (Number(cantidadEmitida) || 0) * (Number(precio) || 0)

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Formulario Principal */}
      <GlassCard className="lg:col-span-7">
        <PanelHeader
          title="Datos para emitir un nuevo vale"
          subtitle="Emisión exclusiva para personal operativo con cargo Chofer"
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Zonal */}
            <div>
              <label className="mb-1.5 flex min-h-[22px] items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                Zonal <span className="ml-1 text-rose-500">*</span>
              </label>
              <select
                required
                value={codZonal}
                onChange={(e) => setCodZonal(e.target.value)}
                className="apple-input"
              >
                <option value="">Seleccione una zonal</option>
                {(zonales.data ?? []).map((z) => (
                  <option key={z.codigo} value={z.codigo}>
                    {z.nombre} ({z.codigo})
                  </option>
                ))}
              </select>
            </div>

            {/* Localidad */}
            <div>
              <label className="mb-1.5 flex min-h-[22px] items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                Localidad <span className="ml-1 text-rose-500">*</span>
              </label>
              <select
                required
                disabled={!codZonal || localidadesQuery.isLoading}
                value={codLocalidad}
                onChange={(e) => setCodLocalidad(e.target.value)}
                className="apple-input"
              >
                <option value="">
                  {!codZonal
                    ? 'Primero seleccione zonal'
                    : localidadesQuery.isLoading
                      ? 'Cargando...'
                      : 'Seleccione una localidad'}
                </option>
                {(localidadesQuery.data ?? []).map((l) => (
                  <option key={l.codigo} value={l.codigo}>
                    {l.nombre} ({l.codigo})
                  </option>
                ))}
              </select>
            </div>

            {/* Proveedor */}
            <div>
              <label className="mb-1.5 flex min-h-[22px] items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                Proveedor / Grifo <span className="ml-1 text-rose-500">*</span>
              </label>
              <select
                required
                value={codProveedor}
                onChange={(e) => setCodProveedor(e.target.value)}
                className="apple-input"
              >
                <option value="">Seleccione un proveedor</option>
                {(proveedores.data ?? []).map((p) => (
                  <option key={p.codigo} value={p.codigo}>
                    {p.nombre} ({p.codigo})
                  </option>
                ))}
              </select>
            </div>

            {/* Contrato */}
            <div>
              <label className="mb-1.5 flex min-h-[22px] items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                Contrato
              </label>
              <select
                disabled={!codProveedor || contratosQuery.isLoading}
                value={nroContrato}
                onChange={(e) => setNroContrato(e.target.value)}
                className="apple-input"
              >
                <option value="S/C">Sin contrato (Lista de precios)</option>
                {(contratosQuery.data ?? []).map((c) => (
                  <option key={c.codigo} value={c.codigo}>
                    {c.nombre} ({c.codigo})
                  </option>
                ))}
              </select>
            </div>

            {/* Chofer (auto-completado y bloqueado con sesión activa) */}
            <div>
              <label className="mb-1.5 flex min-h-[22px] items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>
                  Chofer Solicitante <span className="text-rose-500">*</span>
                </span>
                {isChoferLogueado && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/12 px-2 py-0.5 text-[10px] font-semibold text-orange-700 dark:text-orange-300">
                    <Lock className="h-3 w-3" /> Tu perfil
                  </span>
                )}
              </label>
              {isChoferLogueado ? (
                <input
                  readOnly
                  value={`${user?.nombreCompleto} (${user?.dni})`}
                  className="apple-input font-semibold"
                />
              ) : (
                <select
                  required
                  value={codTrabajador}
                  onChange={(e) => setCodTrabajador(e.target.value)}
                  className="apple-input"
                >
                  <option value="">Seleccione un chofer</option>
                  {(choferes.data ?? []).map((t) => (
                    <option key={t.codigo} value={t.codigo}>
                      {t.nombre} ({t.codigo})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Suministro */}
            <div>
              <label className="mb-1.5 flex min-h-[22px] items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                Combustible <span className="ml-1 text-rose-500">*</span>
              </label>
              <select
                required
                disabled={suministrosQuery.isLoading}
                value={idSuministro}
                onChange={(e) => setIdSuministro(e.target.value)}
                className="apple-input"
              >
                <option value="">Seleccione combustible</option>
                {(suministrosQuery.data ?? []).map((s) => (
                  <option key={s.codigo} value={s.codigo}>
                    {s.codigo} — {s.nombre}
                    {s.precio != null ? ` (S/ ${Number(s.precio).toFixed(2)})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Galones */}
            <div>
              <label className="mb-1.5 flex min-h-[22px] items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                Galones autorizados <span className="ml-1 text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={0.01}
                step={0.01}
                placeholder="20.00"
                value={cantidadEmitida}
                onChange={(e) => setCantidadEmitida(e.target.value)}
                className="apple-input tabular-nums"
              />
            </div>

            {/* Precio */}
            <div>
              <label className="mb-1.5 flex min-h-[22px] items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>
                  Precio por galón (S/) <span className="text-rose-500">*</span>
                </span>
                {esPrecioFijoContrato && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/12 px-2 py-0.5 text-[10px] font-semibold text-orange-700 dark:text-orange-300">
                    <Lock className="h-3 w-3" /> Contrato
                  </span>
                )}
              </label>
              <input
                type="number"
                required
                min={0.01}
                step={0.01}
                readOnly={esPrecioFijoContrato}
                placeholder="17.80"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                className="apple-input tabular-nums"
              />
            </div>

            {/* Centro de Costo */}
            <div>
              <label className="mb-1.5 flex min-h-[22px] items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                Centro de Costo <span className="ml-1 text-rose-500">*</span>
              </label>
              <select
                required
                value={codCentrocosto}
                onChange={(e) => setCodCentrocosto(e.target.value)}
                className="apple-input"
              >
                <option value="">Seleccione centro de costo</option>
                {(centros.data ?? []).map((c) => (
                  <option key={c.codigo} value={c.codigo}>
                    {c.nombre} ({c.codigo})
                  </option>
                ))}
              </select>
            </div>

            {/* Unidad Móvil */}
            <div>
              <label className="mb-1.5 flex min-h-[22px] items-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                Unidad Móvil <span className="ml-1 text-rose-500">*</span>
              </label>
              <select
                required
                value={codigoUnidad}
                onChange={(e) => setCodigoUnidad(e.target.value)}
                className="apple-input"
              >
                <option value="">Seleccione una unidad</option>
                {(unidades.data ?? []).map((u) => (
                  <option key={u.codigo} value={u.codigo}>
                    {u.nombre} (#{u.codigo})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Observación */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Observación (opcional)
            </label>
            <textarea
              rows={2}
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              placeholder="Ej. Inspección de planta o ruta operativa..."
              className="apple-input"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" loading={mutation.isPending}>
              <FilePlus2 className="h-4 w-4" />
              Emitir vale de combustible
            </Button>
            <Button variant="secondary" onClick={limpiar} disabled={mutation.isPending}>
              <RotateCcw className="h-4 w-4" />
              Limpiar
            </Button>
          </div>
        </form>

        {errorMsg && (
          <ResultBanner status="error" title="No se pudo registrar el vale" message={errorMsg} />
        )}

        {resultado && (
          <div className="space-y-3">
            <ResultBanner
              status="success"
              title="Vale registrado correctamente en estado 0 — EMITIDO"
              message={resultado.mensaje}
              details={[
                { label: 'Código generado', value: resultado.codigoVale },
                { label: 'Galones', value: `${numero(resultado.cantidadEmitida)} gal` },
                { label: 'Precio aplicado', value: moneda(resultado.precio) },
              ]}
            />
            <div className="flex flex-wrap justify-end gap-2">
              {canAccess('autorizar') ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/autorizar?codigo=${resultado.codigoVale}`)}
                >
                  Ir a Autorizar vale {resultado.codigoVale}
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

      {/* Vista Previa Estilo Energy Pass */}
      <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
        <GlassCard>
          <PanelHeader
            title="Vista previa del vale"
            subtitle="Se actualiza en tiempo real"
            action={
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                <Sparkles className="h-3 w-3" /> Estado 0 · Emitido
              </span>
            }
          />

          <div className="energy-surface relative overflow-hidden rounded-[22px] p-6 text-white shadow-xl">
            <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-orange-500/25 blur-2xl" />
            <div className="relative z-10 flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-orange-300/90">
                  Logística360 · Vale Combustible
                </span>
                <div className="mt-1 font-mono text-xl font-bold tracking-tight tabular-nums">
                  {resultado?.codigoVale ?? 'AAAAMMNNNN'}
                </div>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/20 text-orange-300 ring-1 ring-orange-400/30">
                <Fuel className="h-5 w-5" />
              </div>
            </div>

            <div className="relative z-10 mt-6 space-y-2.5 border-t border-white/15 pt-4 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Grifo</span>
                <span className="truncate font-semibold">{proveedorNombre}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Contrato</span>
                <span className="font-semibold">{contratoEfectivo}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Combustible</span>
                <span className="truncate font-semibold">
                  {suministroObj ? suministroObj.nombre : 'Por seleccionar'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Chofer emisor</span>
                <span className="truncate font-semibold">{choferNombre}</span>
              </div>
            </div>

            <div className="relative z-10 mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/25 p-3.5 text-center backdrop-blur-sm">
              <div>
                <div className="text-[10px] text-slate-400">Galones</div>
                <div className="mt-0.5 text-sm font-bold tabular-nums">
                  {cantidadEmitida ? numero(cantidadEmitida) : '0.00'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Precio / gal</div>
                <div className="mt-0.5 text-sm font-bold tabular-nums">
                  {precio ? moneda(precio) : 'S/ 0.00'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Estimado</div>
                <div className="mt-0.5 text-sm font-bold tabular-nums text-orange-300">
                  {moneda(estimado)}
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        <InfoRuleBox
          title="Reglas de Emisión"
          tone="orange"
          rules={[
            'El código correlativo y la fecha de emisión se asignan automáticamente al confirmar.',
            'Solo personal activo con cargo Chofer Operativo puede emitir vales.',
            'Con contrato vigente, el precio pactado se bloquea automáticamente para evitar alteraciones.',
            'Cada vale corresponde a un único grifo y un único tipo de combustible.',
          ]}
        />
      </div>
    </div>
  )
}
