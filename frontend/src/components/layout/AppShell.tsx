import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ChevronRight,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  UserCircle2,
  X,
} from 'lucide-react'
import { NAV_ITEMS, type NavItem } from './navConfig'
import { useAuth } from '@/app/AuthContext'
import { useRealtime } from '@/app/RealtimeContext'
import { useToast } from '@/app/ToastContext'
import { useVales } from '@/hooks/useVales'
import type { Vale } from '@/types/vale'
import type { ModuleId } from '@/types/auth'
import { MODULE_OWNERS, getInitials, getRoleMeta } from '@/lib/permissions'
import { BrandMark } from '@/components/ui/BrandMark'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { NotificationBell } from './NotificationBell'
import { ValeDrawer } from '@/components/ui/ValeDrawer'
import { SpotlightCommand } from '@/components/ui/SpotlightCommand'
import { InstallAppButton } from '@/components/ui/InstallAppButton'
import { LiveChatDrawer } from '@/components/chat/LiveChatDrawer'
import { ChatNotificationBanner } from '@/components/chat/ChatNotificationBanner'
import { cn } from '@/lib/formatters'

const SIDEBAR_STORAGE_KEY = 'logistica360-sidebar'

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout, canAccess } = useAuth()
  const { connected, onlineUsers, unreadCount, typingByCanal, setChatOpen } = useRealtime()
  const { notify } = useToast()
  const { data: vales = [], isError } = useVales()
  const someoneTyping = Object.values(typingByCanal).some((list) => list.length > 0)

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'collapsed'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [spotlightOpen, setSpotlightOpen] = useState(false)
  const [drawerVale, setDrawerVale] = useState<Vale | null>(null)
  const [shakingId, setShakingId] = useState<ModuleId | null>(null)

  const currentNav =
    pathname === '/perfil'
      ? {
          id: 'panel' as ModuleId,
          path: '/perfil',
          label: 'Mi perfil',
          group: 'general' as const,
          tag: 'CUENTA PERSONAL',
          subtitle: 'Actualiza tus datos editables, cambia tu contraseña y revisa tus permisos activos.',
          icon: UserCircle2,
        }
      : (NAV_ITEMS.find((item) => item.path === pathname) ?? NAV_ITEMS[0])
  const roleMeta = getRoleMeta(user?.codCargo)

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? 'collapsed' : 'expanded')
    } catch {
      // Ignore storage quota restrictions
    }
  }, [collapsed])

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

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const handleLockedClick = (item: NavItem) => {
    setShakingId(item.id)
    window.setTimeout(() => {
      setShakingId((prev) => (prev === item.id ? null : prev))
    }, 420)
    notify(
      'Usted no tiene permiso para esta operación',
      'error',
      `El módulo "${item.label}" está reservado para: ${MODULE_OWNERS[item.id]}.`,
    )
  }

  const handleLogout = () => {
    logout()
    notify('Sesión cerrada correctamente', 'info')
    navigate('/login', { replace: true })
  }

  const groups: Array<{ id: 'general' | 'ciclo' | 'control' | 'admin'; title: string }> = [
    { id: 'general', title: 'Resumen' },
    { id: 'ciclo', title: 'Ciclo del Vale' },
    { id: 'control', title: 'Liquidación y Control' },
    { id: 'admin', title: 'Inteligencia y Gobierno' },
  ]

  const renderSidebar = (isCompact: boolean, isMobile = false) => (
    <div className={cn('flex h-full flex-col py-5', isCompact ? 'px-2.5' : 'px-3.5')}>
      {/* Brand + Collapse Toggle */}
      <div
        className={cn(
          'mb-5 flex items-center',
          isCompact ? 'flex-col gap-3' : 'justify-between gap-2 px-1.5',
        )}
      >
        <BrandMark compact={isCompact} size="sm" subtitle="Combustible" />
        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            title={isCompact ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
            aria-label={isCompact ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-500 transition hover:border-orange-400/60 hover:text-orange-600 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-400 dark:hover:text-orange-400"
          >
            {isCompact ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto pr-0.5">
        {groups.map((grp) => (
          <div key={grp.id}>
            {!isCompact ? (
              <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
                {grp.title}
              </div>
            ) : (
              <div className="mx-auto mb-2 h-px w-7 bg-slate-200/80 dark:bg-white/10" />
            )}

            <div className="space-y-1">
              {NAV_ITEMS.filter((item) => item.group === grp.id).map((item) => {
                const Icon = item.icon
                const active = pathname === item.path
                const allowed = canAccess(item.id)
                const isShaking = shakingId === item.id

                if (!allowed) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleLockedClick(item)}
                      title={`${item.label} · Sin permiso (${MODULE_OWNERS[item.id]})`}
                      aria-label={`${item.label} bloqueado`}
                      className={cn(
                        'group relative flex w-full cursor-not-allowed items-center rounded-[12px] text-[13px] font-medium transition-colors',
                        isCompact ? 'justify-center px-2 py-2.5' : 'justify-between gap-2 px-3 py-2.5',
                        'text-slate-400/80 hover:bg-rose-500/8 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/10 dark:hover:text-rose-400',
                        isShaking && 'animate-shake bg-rose-500/10 text-rose-600 dark:text-rose-400',
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Icon className="h-4 w-4 shrink-0 opacity-65" strokeWidth={1.85} />
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </span>

                      {isCompact ? (
                        <span className="absolute right-1.5 top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-slate-200/90 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          <Lock className="h-2.5 w-2.5" />
                        </span>
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 opacity-75" />
                      )}
                    </button>
                  )
                }

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    title={isCompact ? item.label : undefined}
                    className={cn(
                      'group relative flex items-center rounded-[12px] text-[13px] font-medium transition-colors',
                      isCompact ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5',
                      active
                        ? 'text-white'
                        : 'text-slate-600 hover:bg-orange-500/8 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={isMobile ? 'sidebar-active-mobile' : 'sidebar-active-pill'}
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-[12px] bg-gradient-to-r from-orange-500 to-orange-600 shadow-[0_6px_18px_-4px_rgba(234,88,12,0.55)]"
                      />
                    )}
                    <Icon
                      className={cn(
                        'relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105',
                        active
                          ? 'text-white'
                          : 'text-slate-400 group-hover:text-orange-600 dark:text-slate-400 dark:group-hover:text-orange-400',
                      )}
                      strokeWidth={1.85}
                    />
                    {!isCompact && <span className="relative z-10 truncate">{item.label}</span>}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Active User Profile + Mi Perfil + Logout */}
      <div className="mt-4 space-y-2.5 border-t border-slate-200/70 pt-4 dark:border-white/10">
        {isCompact ? (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/perfil')}
              title={`Mi perfil · ${user?.nombreCompleto} (${roleMeta.label})`}
              className={cn(
                'flex h-10 w-10 cursor-pointer items-center justify-center rounded-2xl bg-gradient-to-br text-xs font-bold text-white shadow-sm transition hover:scale-105',
                roleMeta.gradient,
              )}
            >
              {getInitials(user?.nombreCompleto)}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 text-slate-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:text-slate-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
            <InstallAppButton variant="sidebar-compact" />
          </div>
        ) : (
          <div>
            <InstallAppButton variant="sidebar" />
            <div className="rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/90 p-3 dark:border-white/10 dark:bg-[#1C202B]/80">
            <button
              type="button"
              onClick={() => navigate('/perfil')}
              className="group flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-1 text-left transition hover:bg-white/75 dark:hover:bg-white/5"
              title="Abrir Mi perfil"
            >
              <div
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white shadow-sm',
                  roleMeta.gradient,
                )}
              >
                {getInitials(user?.nombreCompleto)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-slate-900 group-hover:text-orange-600 dark:text-white dark:group-hover:text-orange-400">
                  {user?.nombreCompleto || 'Usuario activo'}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset',
                      roleMeta.badgeClass,
                    )}
                  >
                    {roleMeta.short}
                  </span>
                  <span className="truncate font-mono text-[10px] text-slate-400">
                    Mi perfil
                  </span>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-orange-500" />
            </button>

            <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 dark:border-white/10">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    isError
                      ? 'bg-rose-500'
                      : connected
                        ? 'animate-pulse bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                        : 'bg-teal-500 shadow-[0_0_8px_rgba(20,184,166,0.75)]',
                  )}
                />
                {isError
                  ? 'Sin conexión'
                  : connected
                    ? `En vivo · ${Math.max(1, onlineUsers.length)}`
                    : 'En línea'}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                Salir
              </button>
            </div>
          </div>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div
      className="flex min-h-screen"
      style={{ '--sidebar-width': collapsed ? '76px' : '256px' } as CSSProperties}
    >
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 border-r border-slate-200/80 bg-white/80 backdrop-blur-2xl transition-[width] duration-250 ease-out dark:border-white/10 dark:bg-[#111318]/88 lg:block',
          collapsed ? 'w-[76px]' : 'w-[256px]',
        )}
      >
        {renderSidebar(collapsed, false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 h-full w-[272px] max-w-[85vw] border-r border-slate-200/80 bg-white/95 backdrop-blur-2xl dark:border-white/10 dark:bg-[#14171F]/98"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
                aria-label="Cerrar menú"
              >
                <X className="h-5 w-5" />
              </button>
              {renderSidebar(false, true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar Glass */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/70 bg-white/75 px-4 backdrop-blur-2xl sm:px-8 dark:border-white/10 dark:bg-[#0C0E12]/80">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 bg-white/85 text-slate-700 lg:hidden dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-200"
              aria-label="Abrir menú de navegación"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="hidden sm:inline">Logística360</span>
              <span className="hidden sm:inline">/</span>
              <span className="truncate font-semibold text-slate-900 dark:text-white">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Active Role Pill on Topbar */}
            <span
              className={cn(
                'hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset md:inline-flex',
                roleMeta.badgeClass,
              )}
            >
              {roleMeta.label}
            </span>

            {/* Spotlight Search Trigger */}
            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-slate-200/90 bg-white/85 px-3 py-1.5 text-xs text-slate-500 shadow-2xs transition hover:border-orange-400/60 hover:text-slate-800 dark:border-white/10 dark:bg-[#1C202B]/90 dark:text-slate-300 dark:hover:border-orange-400/50"
            >
              <Search className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
              <span className="hidden sm:inline">Buscar vale...</span>
              <kbd className="hidden rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 md:inline dark:bg-slate-800 dark:text-slate-300">
                Ctrl K
              </kbd>
            </button>

            {/* Live Team Chat Trigger */}
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              title="Chat operativo en vivo"
              aria-label="Abrir chat operativo en vivo"
              className="relative flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/85 px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-orange-400/60 hover:text-orange-600 dark:border-white/10 dark:bg-[#1C202B]/90 dark:text-slate-200 dark:hover:border-orange-400/50 dark:hover:text-orange-400"
            >
              <span className="relative flex items-center">
                <MessageCircle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                {connected && (
                  <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#1C202B]" />
                )}
              </span>
              <span className="hidden sm:inline">
                {someoneTyping ? 'Escribiendo...' : 'Chat'}
              </span>
              {unreadCount > 0 && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-extrabold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <NotificationBell />
            <ThemeToggle />
          </div>
        </header>

        {/* Page Container */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-5 sm:px-8 sm:py-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-7">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/10 px-3 py-1 text-[11px] font-bold tracking-wider text-orange-700 dark:bg-orange-400/15 dark:text-orange-300">
                {currentNav.tag}
              </span>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px] dark:text-white">
                {currentNav.label}
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {currentNav.subtitle}
              </p>
            </div>

            <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3.5 py-1.5 text-[11px] font-semibold text-slate-600 backdrop-blur-md sm:flex dark:border-white/10 dark:bg-[#1C202B]/80 dark:text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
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

        <footer className="border-t border-slate-200/60 px-4 py-4 text-center text-xs text-slate-400 sm:px-8 dark:border-white/10 dark:text-slate-500">
          Logística360 · Gestión Integral de Combustible y Liquidación de Facturas
        </footer>
      </div>

      {/* Global Spotlight & Vale Detail Drawer */}
      <SpotlightCommand
        open={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        vales={vales}
        onSelectVale={(v) => setDrawerVale(v)}
      />
      <ValeDrawer vale={drawerVale} onClose={() => setDrawerVale(null)} />
      <ChatNotificationBanner />
      <LiveChatDrawer />
    </div>
  )
}
