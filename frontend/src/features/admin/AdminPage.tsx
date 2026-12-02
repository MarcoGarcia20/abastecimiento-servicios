import { useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import {
  Activity,
  KeyRound,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  UserCog,
  Wallet,
  X,
} from 'lucide-react'
import { proService } from '@/services/proService'
import { useCatalogosMaestros } from '@/hooks/useVales'
import { useToast } from '@/app/ToastContext'
import { GrifosMap } from '@/components/map/GrifosMap'
import {
  Button,
  ConfirmModal,
  GlassCard,
  PanelHeader,
  SegmentedControl,
} from '@/components/ui/Primitives'
import { cn, fechaDetallada, moneda } from '@/lib/formatters'
import type { CargoCodigo } from '@/types/catalogo'
import type { UsuarioAdmin } from '@/types/pro'

type AdminTab = 'usuarios' | 'catalogos' | 'auditoria'

const ALL_ROLES: CargoCodigo[] = ['ADMIN', 'CHOFER', 'JEFE', 'OPERADOR', 'CONTADOR']

export function AdminPage() {
  const { notify } = useToast()
  const queryClient = useQueryClient()
  const { centros } = useCatalogosMaestros()
  const [tab, setTab] = useState<AdminTab>('usuarios')

  // Queries
  const usuariosQuery = useQuery({
    queryKey: ['admin', 'usuarios'],
    queryFn: proService.listarUsuarios,
  })
  const grifosQuery = useQuery({
    queryKey: ['catalogos', 'grifos-mapa'],
    queryFn: proService.listarGrifosMapa,
  })
  const presupuestosQuery = useQuery({
    queryKey: ['inteligencia', 'presupuestos-admin'],
    queryFn: () => proService.obtenerPresupuestos(),
  })
  const auditoriaQuery = useQuery({
    queryKey: ['admin', 'auditoria'],
    queryFn: proService.listarAuditoria,
  })

  // Confirmations & Edit User modal state
  const [pendingRol, setPendingRol] = useState<{
    dni: string
    nombre: string
    rolActual: string
    nuevoRol: CargoCodigo
  } | null>(null)

  const [pendingEstado, setPendingEstado] = useState<{
    dni: string
    nombre: string
    activoDestino: boolean
  } | null>(null)

  const [editingUser, setEditingUser] = useState<UsuarioAdmin | null>(null)
  const [editNombre, setEditNombre] = useState('')
  const [editApPaterno, setEditApPaterno] = useState('')
  const [editApMaterno, setEditApMaterno] = useState('')
  const [editCorreo, setEditCorreo] = useState('')
  const [editCargo, setEditCargo] = useState<CargoCodigo>('CHOFER')
  const [editCentro, setEditCentro] = useState('')

  const [resetTargetDni, setResetTargetDni] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('123456')

  // Nuevo Grifo state
  const [rucGrifo, setRucGrifo] = useState('')
  const [razonGrifo, setRazonGrifo] = useState('')
  const [dirGrifo, setDirGrifo] = useState('')
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number }>({
    lat: -5.1945,
    lng: -80.6328,
  })

  // Nueva Unidad state
  const [placa, setPlaca] = useState('')
  const [tipoVehiculo, setTipoVehiculo] = useState('CAMIONETA')
  const [descUnidad, setDescUnidad] = useState('')

  // Auditoria filter
  const [filtroAudit, setFiltroAudit] = useState('')

  const openEditUser = (u: UsuarioAdmin) => {
    setEditingUser(u)
    setEditNombre(u.nombre || '')
    setEditApPaterno(u.ap_paterno || '')
    setEditApMaterno(u.ap_materno || '')
    setEditCorreo(u.correo || '')
    setEditCargo((u.cod_cargo as CargoCodigo) || 'CHOFER')
    setEditCentro(u.centro_costo || '')
  }

  // Mutations
  const rolMutation = useMutation({
    mutationFn: ({ dni, codCargo }: { dni: string; codCargo: CargoCodigo }) =>
      proService.cambiarRolUsuario(dni, codCargo),
    onSuccess: (res) => {
      setPendingRol(null)
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      notify(res.mensaje, 'success')
    },
    onError: (err: Error) => {
      setPendingRol(null)
      notify(err.message, 'error')
    },
  })

  const estadoMutation = useMutation({
    mutationFn: ({ dni, activo }: { dni: string; activo: boolean }) =>
      proService.cambiarEstadoUsuario(dni, activo),
    onSuccess: (res) => {
      setPendingEstado(null)
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      notify(res.mensaje, 'info')
    },
    onError: (err: Error) => {
      setPendingEstado(null)
      notify(err.message, 'error')
    },
  })

  const editarUsuarioMutation = useMutation({
    mutationFn: ({
      dni,
      payload,
    }: {
      dni: string
      payload: {
        nombre: string
        apPaterno: string
        apMaterno?: string
        correo: string
        codCargo: CargoCodigo
        centroCosto?: string
      }
    }) => proService.editarUsuario(dni, payload),
    onSuccess: (res) => {
      setEditingUser(null)
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      notify(res.mensaje, 'success')
    },
    onError: (err: Error) => notify(err.message, 'error'),
  })

  const passwordMutation = useMutation({
    mutationFn: ({ dni, password }: { dni: string; password: string }) =>
      proService.restablecerPassword(dni, password),
    onSuccess: (res) => {
      setResetTargetDni(null)
      setNewPassword('123456')
      queryClient.invalidateQueries({ queryKey: ['admin', 'auditoria'] })
      notify(res.mensaje, 'success')
    },
    onError: (err: Error) => notify(err.message, 'error'),
  })

  const proveedorMutation = useMutation({
    mutationFn: proService.guardarProveedor,
    onSuccess: () => {
      setRucGrifo('')
      setRazonGrifo('')
      setDirGrifo('')
      queryClient.invalidateQueries({ queryKey: ['catalogos'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'auditoria'] })
      notify('Grifo geolocalizado guardado correctamente', 'success')
    },
    onError: (err: Error) => notify(err.message, 'error'),
  })

  const unidadMutation = useMutation({
    mutationFn: proService.crearUnidadMovil,
    onSuccess: () => {
      setPlaca('')
      setDescUnidad('')
      queryClient.invalidateQueries({ queryKey: ['catalogos'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'auditoria'] })
      notify('Unidad móvil agregada a la flota', 'success')
    },
    onError: (err: Error) => notify(err.message, 'error'),
  })

  const presupuestoMutation = useMutation({
    mutationFn: ({ codigo, monto }: { codigo: string; monto: number }) =>
      proService.actualizarPresupuesto(codigo, monto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inteligencia'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'auditoria'] })
      notify('Presupuesto actualizado', 'success')
    },
    onError: (err: Error) => notify(err.message, 'error'),
  })

  const handleSaveEditUser = (e: FormEvent) => {
    e.preventDefault()
    if (!editingUser) return
    editarUsuarioMutation.mutate({
      dni: editingUser.dni,
      payload: {
        nombre: editNombre.trim(),
        apPaterno: editApPaterno.trim(),
        apMaterno: editApMaterno.trim(),
        correo: editCorreo.trim(),
        codCargo: editCargo,
        centroCosto: editCentro || undefined,
      },
    })
  }

  const handleCrearGrifo = (e: FormEvent) => {
    e.preventDefault()
    proveedorMutation.mutate({
      codProveedor: rucGrifo.trim(),
      razonSocial: razonGrifo.trim(),
      direccion: dirGrifo.trim() || 'Piura, Perú',
      latitud: pickedCoords.lat,
      longitud: pickedCoords.lng,
      codZonal: '01',
      codLocalidad: '02',
    })
  }

  const handleCrearUnidad = (e: FormEvent) => {
    e.preventDefault()
    unidadMutation.mutate({
      placa: placa.trim(),
      tipoVehiculo: tipoVehiculo.trim(),
      descripcion: descUnidad.trim(),
    })
  }

  const eventosFiltrados = useMemo(() => {
    const q = filtroAudit.trim().toLowerCase()
    return (auditoriaQuery.data ?? []).filter(
      (ev) =>
        !q ||
        ev.accion.toLowerCase().includes(q) ||
        (ev.usuarioNombre ?? '').toLowerCase().includes(q) ||
        (ev.entidadId ?? '').toLowerCase().includes(q) ||
        (ev.detalle ?? '').toLowerCase().includes(q),
    )
  }, [auditoriaQuery.data, filtroAudit])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            {
              value: 'usuarios',
              label: 'Usuarios y roles',
              badge: usuariosQuery.data?.length ?? 0,
            },
            {
              value: 'catalogos',
              label: 'Grifos, flota y presupuestos',
              badge: grifosQuery.data?.length ?? 0,
            },
            {
              value: 'auditoria',
              label: 'Bitácora de auditoría',
              badge: auditoriaQuery.data?.length ?? 0,
            },
          ]}
        />

        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            usuariosQuery.refetch()
            grifosQuery.refetch()
            auditoriaQuery.refetch()
          }}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Actualizar
        </Button>
      </div>

      {/* TAB 1: USUARIOS Y ROLES */}
      {tab === 'usuarios' && (
        <GlassCard>
          <PanelHeader
            title="Gestión de cuentas y asignación de roles"
            subtitle="Cada cambio sensible solicita confirmación explícita; usa el lápiz para editar los datos de un colaborador"
          />

          <div className="overflow-x-auto rounded-2xl border border-slate-200/75 dark:border-white/10">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Usuario</th>
                  <th className="px-4 py-3">DNI</th>
                  <th className="px-4 py-3">Rol asignado</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Último acceso</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
                {(usuariosQuery.data ?? []).map((u) => (
                  <tr key={u.dni} className="hover:bg-orange-500/[0.04]">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {u.nombre_completo}
                      </div>
                      <div className="text-[11px] text-slate-400">{u.correo}</div>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums">{u.dni}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.cod_cargo}
                        onChange={(e) => {
                          const nuevo = e.target.value as CargoCodigo
                          if (nuevo === u.cod_cargo) return
                          setPendingRol({
                            dni: u.dni,
                            nombre: u.nombre_completo,
                            rolActual: u.cod_cargo,
                            nuevoRol: nuevo,
                          })
                        }}
                        className="apple-input !h-8 !min-h-[32px] !w-36 !py-1 text-xs font-semibold"
                      >
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          u.activo
                            ? 'bg-teal-500/12 text-teal-700 dark:text-teal-300'
                            : 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
                        )}
                      >
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            u.activo ? 'bg-teal-500' : 'bg-rose-500',
                          )}
                        />
                        {u.activo ? 'Activo' : 'Suspendido'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {u.ultimo_acceso ? fechaDetallada(u.ultimo_acceso) : 'Sin ingresos'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          title="Editar información del usuario"
                          aria-label={`Editar usuario ${u.nombre_completo}`}
                          onClick={() => openEditUser(u)}
                        >
                          <Pencil className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setResetTargetDni(u.dni)}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Clave
                        </Button>
                        <Button
                          size="sm"
                          variant={u.activo ? 'danger' : 'primary'}
                          onClick={() =>
                            setPendingEstado({
                              dni: u.dni,
                              nombre: u.nombre_completo,
                              activoDestino: !u.activo,
                            })
                          }
                        >
                          {u.activo ? 'Suspender' : 'Activar'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* TAB 2: GRIFOS EN MAPA, FLOTA Y PRESUPUESTOS */}
      {tab === 'catalogos' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-7">
            <PanelHeader
              title="Registrar grifo geolocalizado"
              subtitle="Haz clic en el mapa para fijar las coordenadas GPS exactas del proveedor"
            />
            <GrifosMap
              grifos={grifosQuery.data ?? []}
              mode="pick"
              pickedCoords={pickedCoords}
              onPickCoords={setPickedCoords}
              heightClass="h-64"
            />

            <form onSubmit={handleCrearGrifo} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    RUC (11 dígitos) *
                  </label>
                  <input
                    required
                    maxLength={11}
                    value={rucGrifo}
                    onChange={(e) => setRucGrifo(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="Ej. 20601234567"
                    className="apple-input font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Razón Social *
                  </label>
                  <input
                    required
                    value={razonGrifo}
                    onChange={(e) => setRazonGrifo(e.target.value)}
                    placeholder="Ej. ESTACION PRIMAX NORTE S.A.C."
                    className="apple-input"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Dirección referencial
                  </label>
                  <input
                    value={dirGrifo}
                    onChange={(e) => setDirGrifo(e.target.value)}
                    placeholder="Av. Grau 1200, Piura"
                    className="apple-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Lat / Lng
                  </label>
                  <input
                    readOnly
                    value={`${pickedCoords.lat}, ${pickedCoords.lng}`}
                    className="apple-input font-mono text-[11px]"
                  />
                </div>
              </div>
              <Button type="submit" loading={proveedorMutation.isPending}>
                <MapPin className="h-4 w-4" />
                Guardar grifo en el mapa
              </Button>
            </form>
          </GlassCard>

          <GlassCard className="lg:col-span-5">
            <PanelHeader
              title="Nueva unidad móvil"
              subtitle="Incorpora camionetas, volquetes o cisternas a la flota"
            />
            <form onSubmit={handleCrearUnidad} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Placa *
                </label>
                <input
                  required
                  maxLength={15}
                  value={placa}
                  onChange={(e) => setPlaca(e.target.value.toUpperCase())}
                  placeholder="Ej. P4D-902"
                  className="apple-input font-mono font-bold uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tipo de vehículo
                </label>
                <select
                  value={tipoVehiculo}
                  onChange={(e) => setTipoVehiculo(e.target.value)}
                  className="apple-input"
                >
                  <option value="CAMIONETA">CAMIONETA</option>
                  <option value="VOLQUETE">VOLQUETE</option>
                  <option value="CISTERNA">CISTERNA</option>
                  <option value="MAQUINARIA">MAQUINARIA</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Descripción del vehículo *
                </label>
                <input
                  required
                  value={descUnidad}
                  onChange={(e) => setDescUnidad(e.target.value)}
                  placeholder="Ej. CAMIONETA FORD RANGER 4X4"
                  className="apple-input"
                />
              </div>
              <Button type="submit" loading={unidadMutation.isPending}>
                <Plus className="h-4 w-4" />
                Registrar unidad móvil
              </Button>
            </form>

            <div className="mt-6 border-t border-slate-200/70 pt-5 dark:border-white/10">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <Wallet className="h-4 w-4 text-orange-500" />
                Topes mensuales (Centros de Costo)
              </div>
              <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {(presupuestosQuery.data ?? []).slice(0, 6).map((c) => (
                  <div
                    key={c.codCentroCosto}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/75 bg-[#F8F7F4]/80 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#1C202B]/70"
                  >
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-slate-900 dark:text-white">
                        {c.codCentroCosto}
                      </div>
                      <div className="truncate text-[10px] text-slate-500">{c.descripcion}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = window.prompt(
                          `Nuevo presupuesto mensual (S/) para ${c.codCentroCosto}:`,
                          String(c.presupuestoMensual),
                        )
                        if (next && Number(next) > 0) {
                          presupuestoMutation.mutate({
                            codigo: c.codCentroCosto,
                            monto: Number(next),
                          })
                        }
                      }}
                      className="shrink-0 cursor-pointer rounded-lg border border-orange-400/40 bg-orange-500/10 px-2.5 py-1 font-mono text-[11px] font-bold text-orange-700 hover:bg-orange-500/20 dark:text-orange-300"
                    >
                      {moneda(c.presupuestoMensual)}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB 3: BITÁCORA DE AUDITORÍA */}
      {tab === 'auditoria' && (
        <GlassCard>
          <PanelHeader
            title="Bitácora inmutable de auditoría"
            subtitle="Trazabilidad exacta de inicios de sesión, emisiones, aprobaciones, anulaciones y cambios de rol"
            action={
              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={filtroAudit}
                  onChange={(e) => setFiltroAudit(e.target.value)}
                  placeholder="Filtrar acción, usuario o vale..."
                  className="apple-input !min-h-[36px] !py-1 pl-9 text-xs"
                />
              </div>
            }
          />

          <div className="overflow-x-auto rounded-2xl border border-slate-200/75 dark:border-white/10">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-[#1C202B] dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Fecha y Hora</th>
                  <th className="px-4 py-3">Usuario / Rol</th>
                  <th className="px-4 py-3">Acción</th>
                  <th className="px-4 py-3">Referencia</th>
                  <th className="px-4 py-3">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-white/8">
                {eventosFiltrados.map((ev) => (
                  <tr key={ev.idAuditoria} className="hover:bg-orange-500/[0.04]">
                    <td className="px-4 py-3 whitespace-nowrap text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {fechaDetallada(ev.fechaEvento)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {ev.usuarioNombre || 'Sistema'}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400">
                        <UserCog className="h-3 w-3" />
                        {ev.rol || 'SISTEMA'} {ev.usuarioDni ? `· ${ev.usuarioDni}` : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/8 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-800 dark:bg-white/10 dark:text-slate-200">
                        <Activity className="h-3 w-3 text-orange-500" />
                        {ev.accion}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {ev.entidad} #{ev.entidadId || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{ev.detalle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Modal Editar Usuario (Lápiz) */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !editarUsuarioMutation.isPending && setEditingUser(null)}
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              role="dialog"
              aria-modal="true"
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#14171F]/98"
            >
              <div className="energy-surface flex items-center justify-between px-5 py-4 text-white">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/20 text-orange-300">
                    <Pencil className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold">Editar información de colaborador</h3>
                    <p className="font-mono text-[11px] text-slate-300">DNI {editingUser.dni}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                  aria-label="Cerrar modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditUser} className="space-y-3.5 p-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Nombres *
                    </label>
                    <input
                      required
                      value={editNombre}
                      onChange={(e) => setEditNombre(e.target.value)}
                      className="apple-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Ap. paterno *
                    </label>
                    <input
                      required
                      value={editApPaterno}
                      onChange={(e) => setEditApPaterno(e.target.value)}
                      className="apple-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Ap. materno
                    </label>
                    <input
                      value={editApMaterno}
                      onChange={(e) => setEditApMaterno(e.target.value)}
                      className="apple-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Correo corporativo *
                  </label>
                  <input
                    type="email"
                    required
                    value={editCorreo}
                    onChange={(e) => setEditCorreo(e.target.value)}
                    className="apple-input"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Cargo / Rol
                    </label>
                    <select
                      value={editCargo}
                      onChange={(e) => setEditCargo(e.target.value as CargoCodigo)}
                      className="apple-input"
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Centro de costo
                    </label>
                    <select
                      value={editCentro}
                      onChange={(e) => setEditCentro(e.target.value)}
                      className="apple-input"
                    >
                      <option value="">Sin cambio</option>
                      {(centros.data ?? []).map((c) => (
                        <option key={c.codigo} value={c.codigo}>
                          {c.codigo} — {c.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3">
                  <Button
                    variant="secondary"
                    onClick={() => setEditingUser(null)}
                    disabled={editarUsuarioMutation.isPending}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" loading={editarUsuarioMutation.isPending}>
                    <Save className="h-4 w-4" />
                    Guardar cambios
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ConfirmModal: Cambiar Rol */}
      <ConfirmModal
        open={pendingRol !== null}
        title="¿Estás seguro de cambiar este rol?"
        message={`Cambiar el cargo de ${pendingRol?.nombre ?? ''} (DNI ${pendingRol?.dni ?? ''}) de ${pendingRol?.rolActual ?? ''} a ${pendingRol?.nuevoRol ?? ''}.`}
        detail="Los módulos habilitados y restricciones del usuario se actualizarán de inmediato y quedará registro en la bitácora de auditoría."
        confirmLabel={`Sí, cambiar a ${pendingRol?.nuevoRol ?? ''}`}
        loading={rolMutation.isPending}
        onCancel={() => setPendingRol(null)}
        onConfirm={() =>
          pendingRol &&
          rolMutation.mutate({ dni: pendingRol.dni, codCargo: pendingRol.nuevoRol })
        }
      />

      {/* ConfirmModal: Suspender / Activar Cuenta */}
      <ConfirmModal
        open={pendingEstado !== null}
        title={
          pendingEstado?.activoDestino
            ? '¿Reactivar esta cuenta?'
            : '¿Estás seguro de suspender esta cuenta?'
        }
        message={
          pendingEstado?.activoDestino
            ? `El usuario ${pendingEstado?.nombre ?? ''} volverá a tener acceso al sistema.`
            : `El usuario ${pendingEstado?.nombre ?? ''} (DNI ${pendingEstado?.dni ?? ''}) no podrá iniciar sesión hasta ser reactivado.`
        }
        detail="Esta acción queda registrada en la bitácora de auditoría."
        confirmLabel={pendingEstado?.activoDestino ? 'Sí, reactivar cuenta' : 'Sí, suspender cuenta'}
        tone={pendingEstado?.activoDestino ? 'info' : 'danger'}
        loading={estadoMutation.isPending}
        onCancel={() => setPendingEstado(null)}
        onConfirm={() =>
          pendingEstado &&
          estadoMutation.mutate({
            dni: pendingEstado.dni,
            activo: pendingEstado.activoDestino,
          })
        }
      />

      {/* ConfirmModal: Restablecer contraseña */}
      <ConfirmModal
        open={resetTargetDni !== null}
        title="Restablecer contraseña"
        message={`Se asignará la clave temporal "${newPassword}" al usuario con DNI ${resetTargetDni ?? ''}.`}
        detail="El usuario podrá ingresar de inmediato con esta nueva contraseña cifrada con BCrypt."
        confirmLabel="Sí, actualizar clave"
        loading={passwordMutation.isPending}
        onCancel={() => setResetTargetDni(null)}
        onConfirm={() =>
          resetTargetDni &&
          passwordMutation.mutate({ dni: resetTargetDni, password: newPassword })
        }
      />
    </div>
  )
}
