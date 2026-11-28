import type { ReactNode } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, Lock } from 'lucide-react'
import { useAuth } from '@/app/AuthContext'
import { MODULE_OWNERS, getRoleMeta } from '@/lib/permissions'
import { Button, GlassCard } from '@/components/ui/Primitives'
import type { ModuleId } from '@/types/auth'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-orange-600 dark:text-orange-400" />
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Validando sesión de usuario...
        </p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return <>{children}</>
}

export function RequireRole({
  moduleId,
  children,
}: {
  moduleId: ModuleId
  children: ReactNode
}) {
  const { user, canAccess } = useAuth()
  const navigate = useNavigate()

  if (!canAccess(moduleId)) {
    const role = getRoleMeta(user?.codCargo)
    const owner = MODULE_OWNERS[moduleId]

    return (
      <GlassCard className="mx-auto max-w-xl text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/12 text-rose-600 ring-1 ring-rose-500/20 dark:text-rose-400">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Usted no tiene permiso para esta operación
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Tu perfil actual (<strong className="font-semibold">{role.label}</strong>) no incluye
          acceso a este módulo. Esta operación está reservada para:{' '}
          <strong className="font-semibold text-orange-600 dark:text-orange-400">{owner}</strong>.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Button onClick={() => navigate('/panel')}>
            <ArrowLeft className="h-4 w-4" />
            Volver al Panel principal
          </Button>
        </div>
      </GlassCard>
    )
  }

  return <>{children}</>
}
