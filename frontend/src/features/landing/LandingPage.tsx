import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FilePlus2,
  Fuel,
  Gauge,
  LayoutDashboard,
  Lock,
  Receipt,
  ShieldCheck,
  Sparkles,
  Truck,
  UserCheck,
} from 'lucide-react'
import { useAuth } from '@/app/AuthContext'
import { ROLE_META } from '@/lib/permissions'
import { BrandMark } from '@/components/ui/BrandMark'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { InstallAppButton } from '@/components/ui/InstallAppButton'
import { Button } from '@/components/ui/Primitives'
import { cn } from '@/lib/formatters'
import type { CargoCodigo } from '@/types/catalogo'

interface PassStage {
  step: string
  status: string
  tone: string
  code: string
  vehicle: string
  fuel: string
  gallons: string
  amount: string
  detail: string
}

const PASS_STAGES: PassStage[] = [
  {
    step: '01 · Emitido',
    status: 'PENDIENTE DE FIRMA',
    tone: 'bg-amber-400/20 text-amber-300 ring-amber-400/30',
    code: '2026110042',
    vehicle: 'Unidad #10 · Hilux 4x4',
    fuel: 'Diésel B5 S-50',
    gallons: '24.00 gal emitidos',
    amount: 'S/ 364.80',
    detail: 'Tarifa contractual asegurada al instante.',
  },
  {
    step: '02 · Autorizado',
    status: 'APROBADO POR JEFATURA',
    tone: 'bg-sky-400/20 text-sky-300 ring-sky-400/30',
    code: '2026110042',
    vehicle: 'Unidad #10 · Hilux 4x4',
    fuel: 'Diésel B5 S-50',
    gallons: '24.00 gal aprobados',
    amount: 'S/ 364.80',
    detail: 'Firma digital única del Jefe de Área.',
  },
  {
    step: '03 · Usado',
    status: 'DESPACHADO EN GRIFO',
    tone: 'bg-teal-400/20 text-teal-300 ring-teal-400/30',
    code: '2026110042',
    vehicle: 'Ticket TCK-202611-042',
    fuel: 'Diésel B5 S-50',
    gallons: '22.50 gal reales',
    amount: 'S/ 342.00',
    detail: 'Consumo real validado sin exceder el tope.',
  },
  {
    step: '04 · Facturado',
    status: 'LIQUIDADO CONTABLEMENTE',
    tone: 'bg-orange-400/20 text-orange-300 ring-orange-400/30',
    code: '2026110042',
    vehicle: 'Factura N° 2088 · Grifo Norte',
    fuel: 'Diésel B5 S-50',
    gallons: '22.50 gal conciliados',
    amount: 'S/ 342.00',
    detail: 'Agrupado por proveedor listo para auditoría.',
  },
]

const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'Emisión con tarifa protegida',
    description:
      'El chofer solicita combustible indicando vehículo y suministro; el sistema fija el precio vigente de contrato automáticamente.',
    icon: FilePlus2,
    accent: 'bg-orange-500/12 text-orange-600 dark:text-orange-400',
  },
  {
    number: '02',
    title: 'Autorización por Jefatura',
    description:
      'Solo el Jefe de Área habilita el vale para despacho o registra una anulación con motivo verificable.',
    icon: ShieldCheck,
    accent: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
  },
  {
    number: '03',
    title: 'Despacho y ticket en grifo',
    description:
      'El operador registra los galones reales abastecidos, cierra el vale y genera el ticket de atención correlativo.',
    icon: Fuel,
    accent: 'bg-teal-500/12 text-teal-600 dark:text-teal-300',
  },
  {
    number: '04',
    title: 'Facturación y analítica',
    description:
      'Contabilidad agrupa vales por grifo en una factura comercial y consulta el gasto real mensual en tiempo real.',
    icon: BarChart3,
    accent: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
  },
]

const ROLE_CARDS: Array<{
  code: CargoCodigo
  icon: typeof Truck
  highlights: string[]
}> = [
  {
    code: 'CHOFER',
    icon: Truck,
    highlights: ['Emitir vales de combustible', 'Consultar estado de ruta', 'Descargar comprobante PDF'],
  },
  {
    code: 'JEFE',
    icon: UserCheck,
    highlights: ['Autorizar vales emitidos', 'Anular con motivo registrado', 'Supervisar analítica de gastos'],
  },
  {
    code: 'OPERADOR',
    icon: Gauge,
    highlights: ['Registrar consumo en grifo', 'Emitir ticket correlativo', 'Imprimir constancia PDF'],
  },
  {
    code: 'CONTADOR',
    icon: Receipt,
    highlights: ['Asociar y conciliar facturas', 'Desasociar correcciones', 'Analizar gasto anual y mensual'],
  },
]

export function LandingPage() {
  const { isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [stageIndex, setStageIndex] = useState(2)
  const stage = PASS_STAGES[stageIndex]

  return (
    <div className="min-h-screen">
      {/* Top Navbar Glass */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/75 backdrop-blur-2xl dark:border-white/10 dark:bg-[#0C0E12]/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="shrink-0">
            <BrandMark size="sm" subtitle="Control de Flota" />
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 md:flex dark:text-slate-300">
            <a href="#flujo" className="transition hover:text-orange-600 dark:hover:text-orange-400">
              Ciclo del Vale
            </a>
            <a href="#roles" className="transition hover:text-orange-600 dark:hover:text-orange-400">
              Roles y Permisos
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <InstallAppButton variant="pill" />
            <ThemeToggle />
            {isAuthenticated && user ? (
              <Button size="sm" onClick={() => navigate('/panel')}>
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Ir al panel</span>
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/login')}
                  className="hidden sm:inline-flex"
                >
                  Iniciar sesión
                </Button>
                <Button size="sm" onClick={() => navigate('/register')}>
                  Crear cuenta
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Hero Copy */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-6"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/25 bg-orange-500/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:border-orange-400/25 dark:text-orange-300">
              <Sparkles className="h-3.5 w-3.5" />
              Plataforma Corporativa de Combustible
            </span>

            <h1 className="mt-5 text-3xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Cada galón controlado,{' '}
              <span className="bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 bg-clip-text text-transparent">
                desde el grifo hasta la factura.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              Centraliza la emisión de vales, la firma de jefatura, el despacho en estación y la
              conciliación contable con permisos separados por cargo operativo.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Button size="lg" onClick={() => navigate('/panel')}>
                  Abrir mi panel operativo
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <>
                  <Button size="lg" onClick={() => navigate('/login')}>
                    Ingresar al sistema
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button variant="secondary" size="lg" onClick={() => navigate('/register')}>
                    Registrar colaborador
                  </Button>
                </>
              )}
            </div>

            {/* Trust metrics */}
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-slate-200/80 pt-6 dark:border-white/10">
              <div>
                <div className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                  5 Roles
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Admin y equipo operativo
                </div>
              </div>
              <div>
                <div className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                  QR + GPS
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Escáner y mapa de grifos
                </div>
              </div>
              <div>
                <div className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                  Antifraude
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Alertas, firma y auditoría
                </div>
              </div>
            </div>
          </motion.div>

          {/* Interactive Energy Pass Preview */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <div className="apple-glass rounded-[26px] p-4 sm:p-5">
              <div className="energy-surface relative overflow-hidden rounded-[20px] p-5 text-white shadow-xl sm:p-6">
                <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-orange-500/25 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-16 -left-12 h-44 w-44 rounded-full bg-amber-500/15 blur-2xl" />

                <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-orange-300/90">
                      Vale Electrónico · Vista Previa
                    </span>
                    <div className="mt-1 font-mono text-xl font-extrabold tracking-tight tabular-nums">
                      #{stage.code}
                    </div>
                  </div>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset',
                      stage.tone,
                    )}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {stage.status}
                  </span>
                </div>

                <div className="relative z-10 mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs backdrop-blur-md">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Referencia
                    </div>
                    <div className="mt-0.5 font-semibold text-white">{stage.vehicle}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Suministro
                    </div>
                    <div className="mt-0.5 font-semibold text-white">{stage.fuel}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Volumen
                    </div>
                    <div className="mt-0.5 font-semibold tabular-nums text-orange-300">
                      {stage.gallons}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Importe
                    </div>
                    <div className="mt-0.5 text-sm font-extrabold tabular-nums text-white">
                      {stage.amount}
                    </div>
                  </div>
                </div>

                <p className="relative z-10 mt-4 flex items-center gap-2 text-xs text-slate-300">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                  {stage.detail}
                </p>
              </div>

              {/* Interactive Stage Switcher */}
              <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {PASS_STAGES.map((item, idx) => {
                  const active = idx === stageIndex
                  return (
                    <button
                      key={item.step}
                      type="button"
                      onClick={() => setStageIndex(idx)}
                      className={cn(
                        'cursor-pointer rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold transition',
                        active
                          ? 'border-orange-500/60 bg-orange-500/10 text-orange-700 dark:border-orange-400/50 dark:text-orange-300'
                          : 'border-slate-200/80 bg-white/60 text-slate-600 hover:border-orange-400/40 dark:border-white/10 dark:bg-[#1C202B]/70 dark:text-slate-300',
                      )}
                    >
                      {item.step}
                    </button>
                  )
                })}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Workflow Bento Section */}
      <section id="flujo" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-orange-600 dark:text-orange-400">
            Flujo Operativo Integrado
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Cuatro pasos claros, cero vacíos de control
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Cada etapa valida el estado del vale antes de avanzar y guarda el responsable exacto de
            cada movimiento.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.number}
                className="apple-glass flex flex-col rounded-[22px] p-5 transition hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-2xl',
                      item.accent,
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-400">{item.number}</span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* 4 Roles Interactive Showcase */}
      <section id="roles" className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-orange-600 dark:text-orange-400">
              Segregación por Perfil
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Un entorno diseñado para cada responsabilidad
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Cada usuario ingresa con su perfil y opera los módulos que le corresponden; las
              opciones fuera de su rol permanecen protegidas con candado.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/login')}>
            Probar acceso por rol
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ROLE_CARDS.map(({ code, icon: Icon, highlights }) => {
            const meta = ROLE_META[code]
            return (
              <div
                key={code}
                className="apple-glass flex flex-col justify-between rounded-[22px] p-5 transition hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md',
                        meta.gradient,
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset',
                        meta.badgeClass,
                      )}
                    >
                      {meta.short}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                    {meta.label}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {meta.description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-slate-200/70 pt-3.5 dark:border-white/10">
                    {highlights.map((h) => (
                      <li
                        key={h}
                        className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/login?demo=${code}`)}
                  className="mt-5 flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200/90 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-orange-500/60 hover:text-orange-600 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-200 dark:hover:border-orange-400/50 dark:hover:text-orange-400"
                >
                  <span>Entrar como {meta.short}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )
          })}
        </div>
      </section>

      {/* Executive Footer */}
      <footer className="border-t border-slate-200/70 bg-white/55 px-4 py-6 dark:border-white/10 dark:bg-[#14171F]/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-xs text-slate-500 sm:flex-row dark:text-slate-400">
          <div className="font-semibold text-slate-700 dark:text-slate-200">
            Logística360 · Control Integral de Abastecimiento y Flota
          </div>
          <div>Gestión de vales, despachos en grifo y liquidación contable.</div>
        </div>
      </footer>
    </div>
  )
}
