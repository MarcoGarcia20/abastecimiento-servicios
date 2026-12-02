import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, Download, MoreVertical, Share, Smartphone, X } from 'lucide-react'
import { cn } from '@/lib/formatters'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// Estado global para no perder el evento nativo al cambiar de página
let cachedPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    cachedPrompt = e as BeforeInstallPromptEvent
    listeners.forEach((fn) => fn())
  })
  window.addEventListener('appinstalled', () => {
    cachedPrompt = null
    listeners.forEach((fn) => fn())
  })
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

interface InstallAppButtonProps {
  variant?: 'sidebar' | 'sidebar-compact' | 'pill'
  className?: string
}

export function InstallAppButton({ variant = 'sidebar', className }: InstallAppButtonProps) {
  const [installed, setInstalled] = useState<boolean>(() => isRunningStandalone())
  const [nativeReady, setNativeReady] = useState<boolean>(() => cachedPrompt !== null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [justInstalled, setJustInstalled] = useState(false)

  useEffect(() => {
    const sync = () => {
      setNativeReady(cachedPrompt !== null)
      setInstalled(isRunningStandalone())
    }
    listeners.add(sync)
    return () => {
      listeners.delete(sync)
    }
  }, [])

  if (installed) return null

  const handleClick = async () => {
    if (cachedPrompt) {
      try {
        await cachedPrompt.prompt()
        const choice = await cachedPrompt.userChoice
        if (choice.outcome === 'accepted') {
          cachedPrompt = null
          setNativeReady(false)
          setJustInstalled(true)
          window.setTimeout(() => setInstalled(true), 1800)
        }
        return
      } catch {
        // Si falla el prompt nativo, mostrar guía visual
      }
    }
    setGuideOpen(true)
  }

  const ios = isIosDevice()

  return (
    <>
      {variant === 'sidebar-compact' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          title="Instalar app en tu dispositivo"
          aria-label="Instalar aplicación"
          className={cn(
            'flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-orange-400/40 bg-orange-500/10 text-orange-600 transition hover:bg-orange-500 hover:text-white dark:border-orange-400/30 dark:text-orange-400',
            className,
          )}
        >
          <Smartphone className="h-4 w-4" />
        </button>
      ) : variant === 'pill' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className={cn(
            'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1.5 text-xs font-bold text-orange-700 transition hover:bg-orange-500 hover:text-white dark:border-orange-400/30 dark:text-orange-300 dark:hover:bg-orange-500 dark:hover:text-white',
            className,
          )}
        >
          <Download className="h-3.5 w-3.5" />
          <span>{justInstalled ? 'Instalada' : 'Instalar app'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className={cn(
            'mb-2.5 flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border border-orange-500/25 bg-gradient-to-r from-orange-500/10 to-amber-500/10 px-3 py-2.5 text-left transition hover:border-orange-500/50 hover:from-orange-500/16 hover:to-amber-500/16 dark:border-orange-400/20',
            className,
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-sm">
              {justInstalled ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Smartphone className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                {justInstalled ? 'App instalada' : 'Instalar app'}
              </div>
              <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                {nativeReady ? 'Un clic para tu celular o PC' : 'Acceso directo en tu celular'}
              </div>
            </div>
          </div>
          <Download className="h-3.5 w-3.5 shrink-0 text-orange-600 dark:text-orange-400" />
        </button>
      )}

      {/* Guía visual limpia estilo Apple para iPhone y Android */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {guideOpen && (
              <div
                onClick={() => setGuideOpen(false)}
                className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/50 p-4 backdrop-blur-xs sm:items-center"
              >
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm overflow-hidden rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-[#151822]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/25">
                        <Smartphone className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          Instalar Logística360
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Úsala como aplicación en tu celular o PC
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGuideOpen(false)}
                      aria-label="Cerrar"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 space-y-2.5 text-xs">
                    <div
                      className={cn(
                        'rounded-2xl border p-3.5',
                        !ios
                          ? 'border-orange-500/35 bg-orange-500/[0.06]'
                          : 'border-slate-200/80 bg-slate-50/80 dark:border-white/10 dark:bg-white/5',
                      )}
                    >
                      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                        <MoreVertical className="h-4 w-4 text-orange-600" />
                        En Android (Chrome) o PC
                      </div>
                      <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                        Toca el menú <strong>⋮</strong> en la esquina superior derecha del navegador
                        y elige <strong>"Instalar aplicación"</strong> o{' '}
                        <strong>"Agregar a pantalla principal"</strong>.
                      </p>
                    </div>

                    <div
                      className={cn(
                        'rounded-2xl border p-3.5',
                        ios
                          ? 'border-orange-500/35 bg-orange-500/[0.06]'
                          : 'border-slate-200/80 bg-slate-50/80 dark:border-white/10 dark:bg-white/5',
                      )}
                    >
                      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                        <Share className="h-4 w-4 text-sky-600" />
                        En iPhone / iPad (Safari)
                      </div>
                      <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                        Toca el botón <strong>Compartir</strong> en la barra inferior y selecciona{' '}
                        <strong>"Agregar a inicio"</strong>.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGuideOpen(false)}
                    className="mt-4 w-full cursor-pointer rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-500/20 transition hover:brightness-105"
                  >
                    Entendido
                  </button>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  )
}
