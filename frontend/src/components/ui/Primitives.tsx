import { useEffect, useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion, type HTMLMotionProps } from 'motion/react'
import { AlertTriangle, CheckCircle2, Info, Loader2, ShieldAlert, XCircle } from 'lucide-react'
import { cn, getEstadoMeta } from '@/lib/formatters'

/* ---------- GlassCard ---------- */
interface GlassCardProps {
  children: ReactNode
  className?: string
  hoverLift?: boolean
}

export function GlassCard({ children, className, hoverLift = false }: GlassCardProps) {
  return (
    <motion.section
      whileHover={hoverLift ? { y: -2 } : undefined}
      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
      className={cn('apple-glass rounded-[20px] p-5 sm:p-6', className)}
    >
      {children}
    </motion.section>
  )
}

/* ---------- KpiCard (Recycled across Panel & Gastos) ---------- */
export type KpiTone = 'orange' | 'amber' | 'teal' | 'sky' | 'rose'

const KPI_TONE_CLASSES: Record<KpiTone, string> = {
  orange: 'bg-orange-500/12 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400',
  amber: 'bg-amber-500/12 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  teal: 'bg-teal-500/12 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300',
  sky: 'bg-sky-500/12 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300',
  rose: 'bg-rose-500/12 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
}

export function KpiCard({
  label,
  value,
  sub,
  tone = 'orange',
  icon: Icon,
}: {
  label: string
  value: ReactNode
  sub?: string
  tone?: KpiTone
  icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <GlassCard hoverLift className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </div>
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
            KPI_TONE_CLASSES[tone],
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-2 whitespace-nowrap text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
        {value}
      </div>
      {sub && (
        <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">{sub}</p>
      )}
    </GlassCard>
  )
}

/* ---------- PanelHeader ---------- */
export function PanelHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[16px] font-semibold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/* ---------- Button ---------- */
type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  children: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const variants: Record<ButtonVariant, string> = {
    primary:
      'bg-gradient-to-b from-orange-500 to-orange-600 text-white shadow-[0_6px_18px_-4px_rgba(234,88,12,0.5)] hover:brightness-105 dark:shadow-[0_6px_20px_-4px_rgba(249,115,22,0.45)]',
    secondary:
      'bg-white text-slate-700 border border-slate-200/90 shadow-xs hover:bg-slate-50 dark:bg-[#1C202B] dark:text-slate-200 dark:border-white/10 dark:hover:bg-[#232836]',
    danger:
      'bg-gradient-to-b from-rose-500 to-rose-600 text-white shadow-[0_6px_18px_-4px_rgba(225,29,72,0.42)] hover:brightness-105',
    ghost:
      'bg-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10',
  }

  const sizes: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'h-8 px-3 text-xs rounded-[10px]',
    md: 'h-10 px-4 text-sm rounded-[12px]',
    lg: 'h-11 px-5 text-sm rounded-[14px]',
  }

  return (
    <motion.button
      type={type}
      whileTap={!disabled && !loading ? { scale: 0.97 } : undefined}
      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
      disabled={disabled || loading}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </motion.button>
  )
}

/* ---------- EstadoBadge ---------- */
export function EstadoBadge({ estado }: { estado: number | null | undefined }) {
  const meta = getEstadoMeta(estado)

  const toneClasses = {
    amber:
      'bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/25',
    blue: 'bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/25',
    emerald:
      'bg-teal-500/12 text-teal-700 ring-teal-500/25 dark:bg-teal-400/15 dark:text-teal-300 dark:ring-teal-400/25',
    rose: 'bg-rose-500/12 text-rose-700 ring-rose-500/25 dark:bg-rose-400/15 dark:text-rose-300 dark:ring-rose-400/25',
  }

  const dotClasses = {
    amber: 'bg-amber-500',
    blue: 'bg-sky-500',
    emerald: 'bg-teal-500',
    rose: 'bg-rose-500',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        toneClasses[meta.tone],
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', dotClasses[meta.tone])} />
      {meta.codigo} · {meta.label}
    </span>
  )
}

/* ---------- AnimatedNumber ---------- */
export function AnimatedNumber({
  value,
  format = (n) => Math.round(n).toString(),
}: {
  value: number
  format?: (val: number) => string
}) {
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    const start = display
    const diff = value - start
    if (Math.abs(diff) < 0.001) {
      setDisplay(value)
      return
    }
    const duration = 420
    const t0 = performance.now()
    let raf = 0

    const step = (now: number) => {
      const progress = Math.min(1, (now - t0) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(start + diff * eased)
      if (progress < 1) {
        raf = requestAnimationFrame(step)
      } else {
        setDisplay(value)
      }
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return <span className="tabular-nums">{format(display)}</span>
}

/* ---------- SegmentedControl ---------- */
export interface SegmentOption<T extends string> {
  value: T
  label: string
  badge?: string | number
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}) {
  const layoutGroup = useId()

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-[14px] border border-slate-200/80 bg-[#F2F0EA]/90 p-1 dark:border-white/10 dark:bg-[#1C202B]/90',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative cursor-pointer rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors',
              active
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-pill-${layoutGroup}`}
                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-[10px] bg-white shadow-sm ring-1 ring-slate-900/5 dark:bg-[#272D3C] dark:ring-white/10"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.label}
              {opt.badge !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[10px] tabular-nums',
                    active
                      ? 'bg-orange-500/15 text-orange-600 dark:bg-orange-400/20 dark:text-orange-300'
                      : 'bg-slate-200/80 text-slate-500 dark:bg-slate-700 dark:text-slate-400',
                  )}
                >
                  {opt.badge}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/* ---------- ResultBanner ---------- */
export function ResultBanner({
  status,
  title,
  message,
  details,
}: {
  status: 'success' | 'error'
  title: string
  message?: string
  details?: Array<{ label: string; value: string }>
}) {
  const isError = status === 'error'
  const Icon = isError ? XCircle : CheckCircle2

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      className={cn(
        'mt-4 rounded-2xl border p-4',
        isError
          ? 'border-rose-200 bg-rose-50/90 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
          : 'border-teal-200 bg-teal-50/90 text-teal-950 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-100',
      )}
    >
      <div className="flex items-start gap-2.5">
        <Icon
          className={cn(
            'mt-0.5 h-5 w-5 shrink-0',
            isError ? 'text-rose-600 dark:text-rose-400' : 'text-teal-600 dark:text-teal-400',
          )}
        />
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold">{title}</h4>
          {message && <p className="mt-1 text-xs leading-relaxed opacity-90">{message}</p>}

          {details && details.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {details.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-teal-500/15 bg-white/80 px-3 py-2 dark:bg-[#14171F]/70"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {item.label}
                  </div>
                  <div className="mt-0.5 truncate text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

/* ---------- ConfirmModal ---------- */
export function ConfirmModal({
  open,
  title,
  message,
  detail,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'info',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  detail?: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'info' | 'danger'
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, loading, onCancel])

  const Icon = tone === 'danger' ? ShieldAlert : AlertTriangle

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !loading && onCancel()}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-md rounded-[22px] border border-slate-200/80 bg-white/95 p-6 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#14171F]/95"
          >
            <div className="flex items-start gap-3.5">
              <div
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
                  tone === 'danger'
                    ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                    : 'bg-orange-500/12 text-orange-600 dark:text-orange-400',
                )}
              >
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{message}</p>
                {detail && (
                  <div className="mt-3 rounded-xl border border-slate-200/70 bg-slate-50/90 px-3.5 py-2.5 text-xs text-slate-600 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-300">
                    {detail}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <Button variant="secondary" onClick={onCancel} disabled={loading}>
                {cancelLabel}
              </Button>
              <Button
                variant={tone === 'danger' ? 'danger' : 'primary'}
                onClick={onConfirm}
                loading={loading}
              >
                {confirmLabel}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/* ---------- InfoRuleBox ---------- */
export function InfoRuleBox({
  title,
  rules,
  tone = 'orange',
}: {
  title: string
  rules: string[]
  tone?: 'orange' | 'blue' | 'amber' | 'emerald' | 'rose'
}) {
  const palette = {
    orange:
      'border-orange-200/80 bg-orange-50/75 text-orange-950 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-100',
    blue: 'border-sky-200/80 bg-sky-50/75 text-sky-950 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-100',
    amber:
      'border-amber-200/80 bg-amber-50/75 text-amber-950 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-100',
    emerald:
      'border-teal-200/80 bg-teal-50/75 text-teal-950 dark:border-teal-500/20 dark:bg-teal-500/10 dark:text-teal-100',
    rose: 'border-rose-200/80 bg-rose-50/75 text-rose-950 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-100',
  }

  return (
    <div className={cn('rounded-2xl border p-4 text-xs leading-relaxed', palette[tone])}>
      <div className="mb-2 flex items-center gap-2 font-semibold">
        <Info className="h-4 w-4 shrink-0" />
        <span>{title}</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-5 opacity-90">
        {rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- EmptyState ---------- */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  action?: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/90 px-6 py-12 text-center dark:border-white/10">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2F0EA] text-slate-400 dark:bg-[#1C202B] dark:text-slate-500">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">{description}</p>
      {action && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  )
}
