import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Lock, Search } from 'lucide-react'
import type { Vale } from '@/types/vale'
import { NAV_ITEMS } from '@/components/layout/navConfig'
import { useAuth } from '@/app/AuthContext'
import { useToast } from '@/app/ToastContext'
import { MODULE_OWNERS } from '@/lib/permissions'
import { EstadoBadge } from './Primitives'
import { cn, moneda } from '@/lib/formatters'

export function SpotlightCommand({
  open,
  onClose,
  vales,
  onSelectVale,
}: {
  open: boolean
  onClose: () => void
  vales: Vale[]
  onSelectVale: (vale: Vale) => void
}) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { canAccess } = useAuth()
  const { notify } = useToast()

  useEffect(() => {
    if (open) setQuery('')
  }, [open])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (open) onClose()
      } else if (e.key === 'Escape' && open) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const term = query.trim().toLowerCase()

  const filteredNav = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) =>
          !term ||
          item.label.toLowerCase().includes(term) ||
          item.tag.toLowerCase().includes(term) ||
          item.subtitle.toLowerCase().includes(term),
      ),
    [term],
  )

  const filteredVales = useMemo(() => {
    if (!term) return vales.slice(-4).reverse()
    return vales
      .filter(
        (v) =>
          v.codigoVale.toLowerCase().includes(term) ||
          (v.ticket ?? '').toLowerCase().includes(term) ||
          (v.nroContrato ?? '').toLowerCase().includes(term) ||
          String(v.codigoFactura ?? '').includes(term) ||
          v.codProveedor.includes(term),
      )
      .slice(0, 6)
  }, [vales, term])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-[22px] border border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#14171F]/95"
          >
            <div className="flex items-center gap-3 border-b border-slate-200/70 px-4 py-3.5 dark:border-white/10">
              <Search className="h-5 w-5 text-orange-500" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar módulo o vale por código, ticket TCK, factura..."
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
              <kbd className="rounded-md border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 dark:border-white/10">
                ESC
              </kbd>
            </div>

            <div className="max-h-[60vh] space-y-4 overflow-y-auto p-3">
              {filteredNav.length > 0 && (
                <div>
                  <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Módulos del sistema
                  </div>
                  <div className="space-y-1">
                    {filteredNav.map((item) => {
                      const Icon = item.icon
                      const allowed = canAccess(item.id)
                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => {
                            if (!allowed) {
                              notify(
                                'Usted no tiene permiso para esta operación',
                                'error',
                                `El módulo "${item.label}" está reservado para: ${MODULE_OWNERS[item.id]}.`,
                              )
                              return
                            }
                            navigate(item.path)
                            onClose()
                          }}
                          className={cn(
                            'flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition',
                            allowed
                              ? 'cursor-pointer hover:bg-orange-500/10'
                              : 'cursor-not-allowed opacity-60 hover:bg-rose-500/10',
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F2F0EA] text-slate-700 dark:bg-[#1C202B] dark:text-slate-200">
                              <Icon className="h-4 w-4" />
                            </span>
                            <div>
                              <div className="text-xs font-semibold text-slate-900 dark:text-white">
                                {item.label}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {allowed ? item.tag : `Reservado · ${MODULE_OWNERS[item.id]}`}
                              </div>
                            </div>
                          </div>
                          {allowed ? (
                            <ArrowRight className="h-4 w-4 text-slate-400" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-rose-500" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {filteredVales.length > 0 && (
                <div>
                  <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {term ? 'Vales encontrados' : 'Vales recientes'}
                  </div>
                  <div className="space-y-1">
                    {filteredVales.map((v) => (
                      <button
                        key={v.codigoVale}
                        type="button"
                        onClick={() => {
                          onSelectVale(v)
                          onClose()
                        }}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-orange-500/10"
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                            {v.codigoVale}
                          </span>
                          <EstadoBadge estado={v.estadoVale} />
                          {v.ticket && (
                            <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {v.ticket}
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                          {v.importe != null ? moneda(v.importe) : `${v.cantidadEmitida} gal`}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredNav.length === 0 && filteredVales.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">
                  No se encontraron resultados para “{query}”
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
