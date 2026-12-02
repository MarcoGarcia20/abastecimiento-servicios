import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, KeyRound, Lock, Mail, Save, ShieldCheck, User } from 'lucide-react'
import { authService } from '@/services/authService'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import { NAV_ITEMS } from '@/components/layout/navConfig'
import { getInitials, getRoleMeta } from '@/lib/permissions'
import { Button, GlassCard, PanelHeader, ResultBanner } from '@/components/ui/Primitives'
import { cn, fechaDetallada } from '@/lib/formatters'

export function PerfilPage() {
  const { user, updateSessionUser, canAccess } = useAuth()
  const { notify } = useToast()
  const queryClient = useQueryClient()

  const perfilQuery = useQuery({
    queryKey: ['auth', 'perfil'],
    queryFn: authService.obtenerPerfil,
  })

  const [nombre, setNombre] = useState('')
  const [apPaterno, setApPaterno] = useState('')
  const [apMaterno, setApMaterno] = useState('')
  const [correo, setCorreo] = useState('')

  const [passwordActual, setPasswordActual] = useState('')
  const [passwordNueva, setPasswordNueva] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [passError, setPassError] = useState<string | null>(null)

  useEffect(() => {
    if (perfilQuery.data) {
      setNombre(perfilQuery.data.nombre || '')
      setApPaterno(perfilQuery.data.apPaterno || '')
      setApMaterno(perfilQuery.data.apMaterno || '')
      setCorreo(perfilQuery.data.correo || '')
    }
  }, [perfilQuery.data])

  const roleMeta = getRoleMeta(user?.codCargo)

  const perfilMutation = useMutation({
    mutationFn: authService.actualizarPerfil,
    onSuccess: (updated) => {
      updateSessionUser(updated)
      queryClient.invalidateQueries({ queryKey: ['auth', 'perfil'] })
      notify('Datos de perfil actualizados correctamente', 'success')
    },
    onError: (err: Error) => notify(err.message, 'error'),
  })

  const passwordMutation = useMutation({
    mutationFn: authService.cambiarPassword,
    onSuccess: (res) => {
      setPasswordActual('')
      setPasswordNueva('')
      setPasswordConfirm('')
      setPassError(null)
      notify(res.mensaje, 'success')
    },
    onError: (err: Error) => {
      setPassError(err.message)
      notify(err.message, 'error')
    },
  })

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault()
    perfilMutation.mutate({
      nombre: nombre.trim(),
      apPaterno: apPaterno.trim(),
      apMaterno: apMaterno.trim(),
      correo: correo.trim(),
    })
  }

  const handleChangePassword = (e: FormEvent) => {
    e.preventDefault()
    setPassError(null)
    if (passwordNueva.length < 6) {
      setPassError('La nueva contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (passwordNueva !== passwordConfirm) {
      setPassError('Las contraseñas nuevas no coinciden.')
      return
    }
    passwordMutation.mutate({ passwordActual, passwordNueva })
  }

  return (
    <div className="space-y-6">
      {/* Cabecera de Perfil */}
      <section className="energy-surface relative overflow-hidden rounded-[24px] p-6 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-orange-500/25 blur-3xl" />
        <div className="relative z-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              className={cn(
                'flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl font-extrabold text-white shadow-lg ring-2 ring-white/20',
                roleMeta.gradient,
              )}
            >
              {getInitials(user?.nombreCompleto)}
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-orange-500/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-200">
                <ShieldCheck className="h-3 w-3" />
                {roleMeta.label}
              </span>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                {user?.nombreCompleto}
              </h2>
              <p className="text-xs text-slate-300">
                DNI {user?.dni} · {user?.correo}
              </p>
            </div>
          </div>

          {perfilQuery.data?.ultimoAcceso && (
            <div className="rounded-2xl border border-white/10 bg-white/8 px-4 py-2.5 text-xs">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Último acceso
              </div>
              <div className="mt-0.5 font-semibold tabular-nums text-white">
                {fechaDetallada(perfilQuery.data.ultimoAcceso)}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Datos Personales Editables */}
        <GlassCard className="lg:col-span-7">
          <PanelHeader
            title="Información personal editable"
            subtitle="Tu DNI y tu cargo asignado solo pueden ser modificados por un Administrador"
          />

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>DNI</span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                    <Lock className="h-3 w-3" /> Protegido
                  </span>
                </label>
                <input readOnly value={user?.dni ?? ''} className="apple-input font-mono font-bold" />
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Cargo / Rol</span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                    <Lock className="h-3 w-3" /> Asignado por Admin
                  </span>
                </label>
                <input readOnly value={roleMeta.label} className="apple-input font-semibold" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nombres *
                </label>
                <input
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="apple-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Apellido paterno *
                </label>
                <input
                  required
                  value={apPaterno}
                  onChange={(e) => setApPaterno(e.target.value)}
                  className="apple-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Apellido materno
                </label>
                <input
                  value={apMaterno}
                  onChange={(e) => setApMaterno(e.target.value)}
                  className="apple-input"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <Mail className="h-3.5 w-3.5 text-orange-500" />
                Correo corporativo *
              </label>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                className="apple-input"
              />
            </div>

            <Button type="submit" loading={perfilMutation.isPending}>
              <Save className="h-4 w-4" />
              Guardar cambios de perfil
            </Button>
          </form>
        </GlassCard>

        {/* Seguridad + Permisos */}
        <div className="space-y-6 lg:col-span-5">
          <GlassCard>
            <PanelHeader
              title="Cambiar contraseña"
              subtitle="Mantén tu cuenta protegida con una clave segura"
            />

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Contraseña actual *
                </label>
                <input
                  type="password"
                  required
                  value={passwordActual}
                  onChange={(e) => setPasswordActual(e.target.value)}
                  className="apple-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nueva contraseña (mín. 6 caracteres) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwordNueva}
                  onChange={(e) => setPasswordNueva(e.target.value)}
                  className="apple-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Confirmar nueva contraseña *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  className="apple-input"
                />
              </div>

              <Button type="submit" variant="secondary" loading={passwordMutation.isPending}>
                <KeyRound className="h-4 w-4" />
                Actualizar contraseña
              </Button>
            </form>

            {passError && (
              <ResultBanner status="error" title="No se pudo cambiar la clave" message={passError} />
            )}
          </GlassCard>

          <GlassCard>
            <PanelHeader
              title="Permisos de tu rol"
              subtitle="Módulos habilitados y restringidos para tu perfil actual"
            />
            <div className="flex flex-wrap gap-1.5">
              {NAV_ITEMS.map((item) => {
                const allowed = canAccess(item.id)
                return (
                  <span
                    key={item.id}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                      allowed
                        ? 'bg-teal-500/12 text-teal-700 dark:text-teal-300'
                        : 'bg-slate-200/75 text-slate-400 dark:bg-white/5 dark:text-slate-500',
                    )}
                  >
                    {allowed ? <Check className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                    {item.label}
                  </span>
                )
              })}
            </div>
          </GlassCard>
        </div>
      </div>
      <span className="hidden">
        <User />
      </span>
    </div>
  )
}
