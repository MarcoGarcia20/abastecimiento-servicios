import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Fuel, Menu, Moon, Search, Sun, X } from 'lucide-react'
import { NAV_ITEMS } from './navConfig'
import { useTheme } from '@/app/ThemeContext'
import { useVales } from '@/hooks/useVales'
import type { Vale } from '@/types/vale'
import { ValeDrawer } from '@/components/ui/ValeDrawer'
import { SpotlightCommand } from '@/components/ui/SpotlightCommand'
import { cn } from '@/lib/formatters'

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const { isDark, toggleTheme } = useTheme()
  const { data: vales = [], isError } = useVales()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [spotlightOpen, setSpotlightOpen] = useState(false)
  const [drawerVale, setDrawerVale] = useState<Vale | null>(null)

  const currentNav = NAV_ITEMS.find((item) => item.path === pathname) ?? NAV_ITEMS[0]

  // Permitir Ctrl+K desde cualquier lugar para abrir Spotlight
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSpotlightOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Cerrar sidebar móvil al cambiar de ruta
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const groups: Array<{ id: 'general' | 'ciclo' | 'control'; title: string }> = [
    { id: 'general', title: 'Resumen' },
    { id: 'ciclo', title: 'Ciclo del Vale' },
    { id: 'control', title: 'Liquidación y Control' },
  ]

  const sidebarContent = (
    <div className="flex h-full flex-col px-3.5 py-6">
      {/* Brand */}
      <div className="mb-6 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-gradient-to-br from-[#0A84FF] via-[#0066CC] to-[#4F46E5] text-white shadow-[0_8px_20px_-4px_rgba(0,113,227,0.5)]">
          <Fuel className="h-5 w-5" />
        </div>
        <div>
          <div className="text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
            Logística<span className="text-[#0071E3] dark:text-[#0A84FF]">360</span>
          </div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            Gestión de Combustible
          </div>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto pr-1">
        {groups.map((grp) => (
          <div key={grp.id}>
            <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
              {grp.title}
            </div>
            <div className="space-y-1">
              {NAV_ITEMS.filter((item) => item.group === grp.id).map((item) => {
                const Icon = item.icon
                const active = pathname === item.path
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13px] font-medium transition-colors',
                      active
                        ? 'text-white'
                        : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-[12px] bg-gradient-to-r from-[#0A84FF] to-[#2563EB] shadow-[0_6px_18px_-4px_rgba(0,113,227,0.55)]"
                      />
                    )}
                    <Icon
                      className={cn(
                        'relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105',
                        active ? 'text-white' : 'text-slate-400 group-hover:text-[#0071E3] dark:text-slate-400 dark:group-hover:text-[#38BDF8]',
                      )}
                      strokeWidth={1.85}
                    />
                    <span className="relative z-10 truncate">{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Status Card */}
      <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs dark:border-white/10 dark:bg-slate-800/60">
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              isError ? 'bg-rose-500' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]',
            )}
          />
          {isError ? 'Sistema Desconectado' : 'Sistema En Línea'}
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          Logística360 · Control de Flota
        </p>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 border-r border-slate-200/80 bg-white/75 backdrop-blur-2xl dark:border-white/10 dark:bg-[#0C1220]/80 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 h-full w-[264px] border-r border-slate-200/80 bg-white/95 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/95"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
                aria-label="Cerrar menú"
              >
                <X className="h-5 w-5" />
              </button>
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar Glass */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/70 bg-white/70 px-4 backdrop-blur-2xl sm:px-8 dark:border-white/10 dark:bg-[#0B111E]/75">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200/80 bg-white/80 p-2 text-slate-600 lg:hidden dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
              aria-label="Abrir navegación"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="hidden sm:inline">Sistema de Vales</span>
              <span className="hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Spotlight Search Trigger */}
            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              className="flex cursor-pointer items-center gap-2.5 rounded-full border border-slate-200/90 bg-white/85 px-3.5 py-1.5 text-xs text-slate-500 shadow-2xs transition hover:border-blue-400/60 hover:text-slate-800 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-blue-400/40"
            >
              <Search className="h-3.5 w-3.5 text-[#0071E3] dark:text-[#38BDF8]" />
              <span className="hidden md:inline">Buscar vale o servicio...</span>
              <kbd className="hidden rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 sm:inline dark:bg-slate-700 dark:text-slate-300">
                Ctrl K
              </kbd>
            </button>

            {/* Theme Toggle (Light <-> Dark) */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={toggleTheme}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={isDark ? 'Modo Claro Apple' : 'Modo Oscuro'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200/90 bg-white/85 text-slate-700 shadow-2xs transition hover:border-blue-400/50 dark:border-white/10 dark:bg-slate-800/80 dark:text-amber-300"
            >
              <AnimatePresence mode="wait" initial={false}>
                {isDark ? (
                  <motion.span
                    key="sun"
                    initial={{ rotate: -60, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 60, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Sun className="h-4 w-4" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ rotate: 60, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -60, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Moon className="h-4 w-4 text-slate-600" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </header>

        {/* Page Container */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {/* Encabezado del Servicio */}
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-3 py-1 text-[11px] font-bold tracking-wider text-[#0071E3] dark:bg-blue-400/15 dark:text-[#38BDF8]">
                {currentNav.tag}
              </span>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px] dark:text-white">
                {currentNav.label}
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {currentNav.subtitle}
              </p>
            </div>

            <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white/75 px-3.5 py-1.5 text-[11px] font-semibold text-slate-600 backdrop-blur-md sm:flex dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0071E3]" />
              CONTROL DE FLOTA Y COMBUSTIBLE
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="border-t border-slate-200/60 px-8 py-4 text-center text-xs text-slate-400 dark:border-white/10 dark:text-slate-500">
          Logística360 · Gestión Integral de Combustible y Liquidación de Facturas
        </footer>
      </div>

      {/* Drawers globales accesibles desde Spotlight o cualquier pantalla */}
      <SpotlightCommand
        open={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        vales={vales}
        onSelectVale={(v) => setDrawerVale(v)}
      />
      <ValeDrawer vale={drawerVale} onClose={() => setDrawerVale(null)} />
    </div>
  )
}
