import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FilePlus2,
  FileText,
  Lock,
  MapPin,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { catalogosService } from '@/services/catalogosService'
import { valesService } from '@/services/valesService'
import { proService } from '@/services/proService'
import { useCatalogosMaestros, useInvalidateVales } from '@/hooks/useVales'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import type { RegistroValeResponse } from '@/types/vale'
import type { GrifoMapa } from '@/types/catalogo'
import { GrifosMap } from '@/components/map/GrifosMap'
import { ValeQrCard } from '@/components/qr/ValeQrCard'
import { SignaturePad } from '@/components/ui/SignaturePad'
import { WalletFlipCard } from '@/components/ui/WalletFlipCard'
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
  const pendingLocalidadRef = useRef<string | null>(null)

  const [showMap, setShowMap] = useState(true)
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
  const [firmaChofer, setFirmaChofer] = useState<string | null>(null)
  const [resultado, setResultado] = useState<RegistroValeResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const grifosMapaQuery = useQuery({
    queryKey: ['catalogos', 'grifos-mapa'],
    queryFn: proService.listarGrifosMapa,
  })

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
    if (pendingLocalidadRef.current) {
      const targetLoc = pendingLocalidadRef.current
      pendingLocalidadRef.current = null
      setCodLocalidad(targetLoc)
    } else {
      setCodLocalidad('')
    }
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

  const handleSelectGrifoFromMap = (grifo: GrifoMapa) => {
    pendingLocalidadRef.current = grifo.codLocalidad
    setCodZonal(grifo.codZonal)
    setCodLocalidad(grifo.codLocalidad)
    setCodProveedor(grifo.codProveedor)
    setNroContrato(grifo.codContrato || 'S/C')
    notify(
      `Grifo seleccionado: ${grifo.razonSocial}`,
      'info',
      `Contrato ${grifo.codContrato} · Zonal ${grifo.codZonal} autocompletados`,
    )
  }

  const mutation = useMutation({
    mutationFn: valesService.registrarVale,
    onSuccess: (resp) => {
      setErrorMsg(null)
      setResultado(resp)
      invalidateVales()
      notify(`Vale ${resp.codigoVale} emitido con código QR listo`, 'success')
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
    setFirmaChofer(null)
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
      firmaChofer: firmaChofer ?? undefined,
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
    <div className="space-y-6">
      {/* Mapa Interactivo GPS de Grifos */}
      <GlassCard>
        <PanelHeader
          title="Mapa GPS de grifos autorizados"
          subtitle="Ubícate por GPS, compara tarifas por contrato y haz clic en un grifo para autocompletar el vale"
          action={
            <Button size="sm" variant="secondary" onClick={() => setShowMap((v) => !v)}>
              <MapPin className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
              {showMap ? 'Ocultar mapa' : 'Mostrar mapa GPS'}
              {showMap ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </Button>
          }
        />

        <AnimatePresence initial={false}>
          {showMap && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <GrifosMap
                grifos={grifosMapaQuery.data ?? []}
                mode="select"
                selectedProveedor={codProveedor}
                onSelectGrifo={handleSelectGrifoFromMap}
                heightClass="h-64 sm:h-72"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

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

              {/* Chofer */}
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

            {/* Firma Manuscrita del Chofer Solicitante */}
            <SignaturePad
              label="Firma manuscrita del Chofer solicitante (se estampa en el PDF oficial)"
              value={firmaChofer}
              onChange={setFirmaChofer}
            />

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" loading={mutation.isPending}>
                <FilePlus2 className="h-4 w-4" />
                Emitir vale con QR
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
            <div className="mt-4 space-y-3">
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
              <ValeQrCard codigoVale={resultado.codigoVale} />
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
                    Ver comprobante PDF con QR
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

            <WalletFlipCard
              codigoVale={resultado?.codigoVale}
              proveedorNombre={proveedorNombre}
              contrato={contratoEfectivo}
              combustible={suministroObj ? suministroObj.nombre : 'Por seleccionar'}
              choferNombre={choferNombre}
              galones={cantidadEmitida}
              precio={precio}
              estimado={estimado}
              tieneFirma={Boolean(firmaChofer)}
            />
          </GlassCard>

          <InfoRuleBox
            title="Reglas de Emisión"
            tone="orange"
            rules={[
              'El código correlativo, fecha de emisión y QR verificable se generan automáticamente.',
              'Usa el mapa GPS superior para encontrar el grifo más cercano o la mejor tarifa vigente.',
              'Con contrato vigente, el precio pactado se bloquea automáticamente para evitar alteraciones.',
              'Cada vale corresponde a un único grifo y un único tipo de combustible.',
            ]}
          />
        </div>
      </div>
    </div>
  )
}
