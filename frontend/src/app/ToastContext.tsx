import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { playAlert, playSuccess } from '@/lib/soundEngine'
import { cn } from '@/lib/formatters'

type ToastTone = 'success' | 'error' | 'info'

interface ToastItem {
  id: string
  message: string
  detail?: string
  tone: ToastTone
}

interface ToastContextValue {
  notify: (message: string, tone?: ToastTone, detail?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const notify = useCallback(
    (message: string, tone: ToastTone = 'info', detail?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-3), { id, message, detail, tone }])
      if (tone === 'success') playSuccess()
      else if (tone === 'error') playAlert()
      window.setTimeout(() => dismiss(id), 4500)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-[72px] z-50 flex flex-col gap-2.5 sm:inset-x-auto sm:right-5 sm:top-[74px] sm:w-full sm:max-w-sm"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => {
            const Icon =
              toast.tone === 'success'
                ? CheckCircle2
                : toast.tone === 'error'
                  ? AlertCircle
                  : Info

            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: -18, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className={cn(
                  'pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-xl backdrop-blur-xl',
                  'bg-white/95 text-slate-900 border-slate-200/80 dark:bg-[#14171F]/95 dark:text-slate-100 dark:border-white/10',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                    toast.tone === 'success' &&
                      'bg-teal-500/15 text-teal-600 dark:text-teal-400',
                    toast.tone === 'error' &&
                      'bg-rose-500/15 text-rose-600 dark:text-rose-400',
                    toast.tone === 'info' &&
                      'bg-orange-500/15 text-orange-600 dark:text-orange-400',
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={2} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug">{toast.message}</p>
                  {toast.detail && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {toast.detail}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200"
                  aria-label="Cerrar notificación"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider')
  return ctx
}
