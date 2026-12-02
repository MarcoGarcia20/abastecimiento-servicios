import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Eye, EyeOff, KeyRound, LogIn, Sparkles, User } from 'lucide-react'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import { ROLE_META } from '@/lib/permissions'
import { AuthSplitLayout } from '@/components/ui/AuthSplitLayout'
import { Button, ResultBanner } from '@/components/ui/Primitives'
import { cn } from '@/lib/formatters'
import type { CargoCodigo } from '@/types/catalogo'

const DEMO_ROLES: CargoCodigo[] = ['ADMIN', 'CHOFER', 'JEFE', 'OPERADOR', 'CONTADOR']

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const [identificador, setIdentificador] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showDemoAccess, setShowDemoAccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeDemo, setActiveDemo] = useState<CargoCodigo | null>(null)

  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/panel'

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/panel', { replace: true })
    }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    const demoParam = searchParams.get('demo')?.toUpperCase() as CargoCodigo | undefined
    if (demoParam && ROLE_META[demoParam]) {
      setIdentificador(ROLE_META[demoParam].demoDni)
      setPassword('123456')
      setActiveDemo(demoParam)
      setError(null)
    }
  }, [searchParams])

  const executeLogin = async (idValue: string, passValue: string) => {
    setError(null)
    if (!idValue.trim() || !passValue) {
      setError('Ingresa tu DNI o correo corporativo y tu contraseña.')
      return
    }

    setSubmitting(true)
    try {
      const usuario = await login({
        identificador: idValue.trim(),
        password: passValue,
      })
      notify(`Bienvenido, ${usuario.nombreCompleto}`, 'success', `Perfil activo: ${usuario.nombreCargo}`)
      navigate(redirectTo === '/' ? '/panel' : redirectTo, { replace: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar sesión.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void executeLogin(identificador, password)
  }

  const handleDemoClick = (roleCode: CargoCodigo) => {
    const meta = ROLE_META[roleCode]
    setIdentificador(meta.demoDni)
    setPassword('123456')
    setActiveDemo(roleCode)
    void executeLogin(meta.demoDni, '123456')
  }

  return (
    <AuthSplitLayout
      badge="Acceso Seguro por Cargo"
      headline="Opera tu flota con trazabilidad en cada carga."
      description="Ingresa con tu DNI o correo corporativo. El sistema cargará automáticamente tu panel y los módulos habilitados para tu cargo."
      highlights={[
        'Emisión rápida de vales con tarifas vigentes de contrato.',
        'Firmas de autorización y control de anulaciones auditables.',
        'Conciliación contable por proveedor y analítica de consumo.',
      ]}
      sideFooter={
        <div className="flex items-center justify-between text-xs text-slate-300">
          <span>¿Colaborador nuevo en planta?</span>
          <Link
            to="/register"
            className="font-semibold text-orange-400 transition hover:text-orange-300"
          >
            Crear cuenta →
          </Link>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              Iniciar sesión
            </span>
            <button
              type="button"
              onClick={() => setShowDemoAccess((prev) => !prev)}
              title={showDemoAccess ? 'Ocultar accesos de demostración' : 'Mostrar accesos de demostración'}
              aria-label={showDemoAccess ? 'Ocultar accesos de demostración' : 'Mostrar accesos de demostración'}
              aria-expanded={showDemoAccess}
              className={cn(
                'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl transition-all duration-200',
                showDemoAccess
                  ? 'bg-orange-500/10 text-orange-600 opacity-85 hover:opacity-100 dark:text-orange-400'
                  : 'text-slate-400 opacity-25 hover:bg-slate-200/50 hover:opacity-80 dark:text-slate-500 dark:hover:bg-white/10',
              )}
            >
              {showDemoAccess ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Bienvenido a Logística360
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Ingresa con tus credenciales corporativas para acceder a tu panel operativo.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-identificador"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              DNI o correo corporativo
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="login-identificador"
                type="text"
                autoComplete="username"
                value={identificador}
                onChange={(e) => setIdentificador(e.target.value)}
                placeholder="Ej. 41223344 o juan.perez@logistica360.com"
                className="apple-input pl-10"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Contraseña
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                className="apple-input pl-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" size="lg" loading={submitting} className="w-full">
            <LogIn className="h-4 w-4" />
            Entrar al sistema
          </Button>
        </form>

        {error && <ResultBanner status="error" title="No se pudo iniciar sesión" message={error} />}

        {/* Quick 1-click Demo Access (oculto por defecto; visible solo al pulsar el ojo discreto) */}
        <AnimatePresence initial={false}>
          {showDemoAccess && (
            <motion.div
              key="demo-access-panel"
              initial={{ opacity: 0, height: 0, y: -6 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -6 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="mt-6 rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/85 p-4 dark:border-white/10 dark:bg-[#1C202B]/70">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                    Acceso rápido de demostración
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">Clave: 123456</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Haz clic en un cargo para iniciar sesión directamente y verificar sus permisos.
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  {DEMO_ROLES.map((code) => {
                    const meta = ROLE_META[code]
                    const selected = activeDemo === code
                    const isAdmin = code === 'ADMIN'
                    return (
                      <button
                        key={code}
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDemoClick(code)}
                        className={cn(
                          'flex cursor-pointer flex-col rounded-xl border px-3 py-2.5 text-left transition disabled:opacity-60',
                          isAdmin && 'col-span-2',
                          selected
                            ? 'border-orange-500 bg-orange-500/10 dark:border-orange-400'
                            : isAdmin
                              ? 'border-violet-400/50 bg-gradient-to-r from-violet-500/10 via-orange-500/8 to-amber-500/10 hover:border-violet-500 dark:border-violet-400/35'
                              : 'border-slate-200/90 bg-white hover:border-orange-400/70 hover:bg-orange-50/40 dark:border-white/10 dark:bg-[#14171F] dark:hover:border-orange-400/50',
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {meta.short}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">{meta.demoDni}</span>
                        </div>
                        <span className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {meta.demoName}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
          ¿Aún no tienes usuario?{' '}
          <Link
            to="/register"
            className="font-semibold text-orange-600 hover:underline dark:text-orange-400"
          >
            Regístrate aquí
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  )
}
