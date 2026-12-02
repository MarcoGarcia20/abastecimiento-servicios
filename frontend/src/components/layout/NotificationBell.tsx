import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Bell, CheckCircle2, Fuel, Receipt, ShieldCheck } from 'lucide-react'
import { proService } from '@/services/proService'
import { useAuth } from '@/app/AuthContext'
import { cn, fechaHora } from '@/lib/formatters'

export function NotificationBell() {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement | null>(null)

  const { data } = useQuery({
    queryKey: ['notificaciones', user?.codCargo],
    queryFn: proService.obtenerNotificaciones,
    enabled: isAuthenticated,
    refetchInterval: 12_000,
  })

  const items = data?.notificaciones ?? []
  const count = data?.total ?? 0

  useEffect(() => {
    if (!open) return
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const iconFor = (tipo: string) => {
    if (tipo === 'AUTORIZACION') return ShieldCheck
    if (tipo === 'DESPACHO') return Fuel
    if (tipo === 'FACTURA') return Receipt
    return CheckCircle2
  }

  return (
    <div ref={wrapperRef} className="relative">
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Centro de notificaciones"
        title="Notificaciones en tiempo real"
        className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200/90 bg-white/85 text-slate-700 shadow-2xs transition hover:border-orange-400/60 hover:text-orange-600 dark:border-white/10 dark:bg-[#1C202B]/90 dark:text-slate-200 dark:hover:border-orange-400/50"
      >
        <Bell className="h-4 w-4" />
        {count > 0 && (
          <motion.span
            key={count}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 24 }}
            className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-orange-600 px-1 text-[9px] font-extrabold text-white shadow-sm ring-2 ring-white dark:ring-[#0C0E12]"
          >
            {count > 9 ? '9+' : count}
          </motion.span>
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="absolute right-0 mt-2.5 w-[320px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[22px] border border-slate-200/85 bg-white/95 shadow-2xl backdrop-blur-2xl sm:w-[360px] dark:border-white/10 dark:bg-[#14171F]/98"
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3 dark:border-white/10">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  Notificaciones en tiempo real
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Pendientes activos para tu rol · Actualización automática
                </p>
              </div>
              <span className="rounded-full bg-orange-500/12 px-2 py-0.5 text-[10px] font-bold text-orange-700 dark:text-orange-300">
                {count}
              </span>
            </div>

            <div className="max-h-[340px] divide-y divide-slate-200/60 overflow-y-auto dark:divide-white/8">
              {items.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">
                  Todo al día. No tienes tareas pendientes en este momento.
                </div>
              ) : (
                items.map((item) => {
                  const Icon = iconFor(item.tipo)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setOpen(false)
                        navigate(item.ruta)
                      }}
                      className="group flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition hover:bg-orange-500/[0.06]"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                          item.prioridad === 'ALTA'
                            ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                            : 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                            {item.titulo}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-orange-500" />
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                          {item.detalle}
                        </p>
                        {item.fecha && (
                          <div className="mt-1 text-[10px] tabular-nums text-slate-400">
                            {fechaHora(item.fecha)}
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
