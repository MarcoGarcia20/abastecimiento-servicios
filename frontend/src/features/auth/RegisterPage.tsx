import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Lock, UserPlus } from 'lucide-react'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import { NAV_ITEMS } from '@/components/layout/navConfig'
import { ROLE_META } from '@/lib/permissions'
import { AuthSplitLayout } from '@/components/ui/AuthSplitLayout'
import { Button, ResultBanner } from '@/components/ui/Primitives'
import { cn } from '@/lib/formatters'
import type { CargoCodigo } from '@/types/catalogo'

const ROLE_OPTIONS: CargoCodigo[] = ['CHOFER', 'JEFE', 'OPERADOR', 'CONTADOR']

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const [nombre, setNombre] = useState('')
  const [apPaterno, setApPaterno] = useState('')
  const [apMaterno, setApMaterno] = useState('')
  const [dni, setDni] = useState('')
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [codCargo, setCodCargo] = useState<CargoCodigo>('CHOFER')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/panel', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const selectedRole = ROLE_META[codCargo]

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!nombre.trim() || !apPaterno.trim()) {
      setError('Ingresa tus nombres y apellido paterno.')
      return
    }
    if (!/^\d{8}$/.test(dni.trim())) {
      setError('El DNI debe contener exactamente 8 dígitos numéricos.')
      return
    }
    if (!correo.trim() || !correo.includes('@')) {
      setError('Ingresa un correo electrónico válido.')
      return
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }

    setSubmitting(true)
    try {
      const usuario = await register({
        nombre: nombre.trim(),
        apPaterno: apPaterno.trim(),
        apMaterno: apMaterno.trim() || undefined,
        dni: dni.trim(),
        correo: correo.trim().toLowerCase(),
        password,
        codCargo,
      })
      notify(
        'Cuenta creada correctamente',
        'success',
        `Bienvenido ${usuario.nombreCompleto} (${usuario.nombreCargo})`,
      )
      navigate('/panel', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar el registro.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout
      badge="Alta de Colaborador"
      headline="Configura tu acceso según tu cargo operativo."
      description="Al registrarte, el sistema crea tu ficha de trabajador y asigna automáticamente los módulos autorizados para tu rol."
      highlights={[
        'Selecciona tu cargo y previsualiza tus módulos habilitados al instante.',
        'Tus operaciones quedan vinculadas a tu DNI para auditoría interna.',
        'Acceso inmediato al Panel principal tras completar el registro.',
      ]}
      sideFooter={
        <div className="space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-orange-300">
            Módulos para {selectedRole.label}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {NAV_ITEMS.map((item) => {
              const allowed = selectedRole.allowedModules.includes(item.id)
              return (
                <span
                  key={item.id}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold',
                    allowed
                      ? 'bg-teal-500/20 text-teal-200 ring-1 ring-teal-400/30'
                      : 'bg-white/5 text-slate-400 ring-1 ring-white/10',
                  )}
                >
                  {allowed ? <Check className="h-3 w-3" /> : <Lock className="h-2.5 w-2.5" />}
                  {item.label}
                </span>
              )
            })}
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-xl">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
            Registro de usuario
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Crea tu cuenta corporativa
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Completa tus datos y elige el rol con el que operarás dentro de Logística360.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Role selector */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              1. Selecciona tu cargo operativo
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ROLE_OPTIONS.map((code) => {
                const meta = ROLE_META[code]
                const active = codCargo === code
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCodCargo(code)}
                    className={cn(
                      'cursor-pointer rounded-xl border p-2.5 text-left transition',
                      active
                        ? 'border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/30 dark:border-orange-400'
                        : 'border-slate-200/90 bg-white/80 hover:border-orange-400/50 dark:border-white/10 dark:bg-[#1C202B]',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          'h-2.5 w-2.5 rounded-full bg-gradient-to-br',
                          meta.gradient,
                        )}
                      />
                      {active && <Check className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />}
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-slate-900 dark:text-white">
                      {meta.short}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {meta.allowedModules.length} módulos
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Mobile live permissions preview */}
            <div className="mt-2.5 rounded-xl border border-slate-200/80 bg-[#F8F7F4]/90 p-2.5 lg:hidden dark:border-white/10 dark:bg-[#1C202B]/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Accesos para {selectedRole.label}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {NAV_ITEMS.map((item) => {
                  const allowed = selectedRole.allowedModules.includes(item.id)
                  return (
                    <span
                      key={item.id}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                        allowed
                          ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                          : 'bg-slate-200/70 text-slate-400 dark:bg-white/5 dark:text-slate-500',
                      )}
                    >
                      {allowed ? <Check className="h-2.5 w-2.5" /> : <Lock className="h-2.5 w-2.5" />}
                      {item.label}
                    </span>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Personal & Account fields */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nombres *
              </label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Carlos"
                className="apple-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Apellido paterno *
              </label>
              <input
                type="text"
                required
                value={apPaterno}
                onChange={(e) => setApPaterno(e.target.value)}
                placeholder="Ej. Mendoza"
                className="apple-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Apellido materno
              </label>
              <input
                type="text"
                value={apMaterno}
                onChange={(e) => setApMaterno(e.target.value)}
                placeholder="Opcional"
                className="apple-input"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                DNI (8 dígitos) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                required
                value={dni}
                onChange={(e) => setDni(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="Ej. 74128963"
                className="apple-input font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Correo corporativo *
              </label>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="nombre@logistica360.com"
                className="apple-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Contraseña (mín. 6 caracteres) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Crea una contraseña segura"
              className="apple-input"
            />
          </div>

          <Button type="submit" size="lg" loading={submitting} className="w-full">
            <UserPlus className="h-4 w-4" />
            Crear cuenta como {selectedRole.short}
          </Button>
        </form>

        {error && <ResultBanner status="error" title="No se pudo registrar" message={error} />}

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          ¿Ya tienes una cuenta registrada?{' '}
          <Link
            to="/login"
            className="font-semibold text-orange-600 hover:underline dark:text-orange-400"
          >
            Inicia sesión aquí
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  )
}
