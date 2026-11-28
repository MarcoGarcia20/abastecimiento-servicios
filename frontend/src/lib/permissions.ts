import type { AuthUser, ModuleId } from '@/types/auth'
import type { CargoCodigo } from '@/types/catalogo'

export interface RoleMeta {
  code: CargoCodigo
  label: string
  short: string
  demoName: string
  demoDni: string
  demoEmail: string
  gradient: string
  badgeClass: string
  description: string
  ctaLabel: string
  ctaPath: string
  allowedModules: ModuleId[]
}

export const ROLE_META: Record<CargoCodigo, RoleMeta> = {
  CHOFER: {
    code: 'CHOFER',
    label: 'Chofer Operativo',
    short: 'Chofer',
    demoName: 'Juan Pérez Gómez',
    demoDni: '41223344',
    demoEmail: 'juan.perez@logistica360.com',
    gradient: 'from-orange-500 to-orange-600',
    badgeClass:
      'bg-orange-500/12 text-orange-700 ring-orange-500/25 dark:bg-orange-400/15 dark:text-orange-300',
    description: 'Emite vales con tarifa contractual protegida y descarga comprobantes PDF.',
    ctaLabel: 'Emitir nuevo vale',
    ctaPath: '/registrar',
    allowedModules: ['panel', 'registrar', 'pdf'],
  },
  JEFE: {
    code: 'JEFE',
    label: 'Jefe de Área',
    short: 'Jefe',
    demoName: 'Roberto Sandoval Vega',
    demoDni: '40112233',
    demoEmail: 'roberto.sandoval@logistica360.com',
    gradient: 'from-amber-500 to-amber-600',
    badgeClass:
      'bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300',
    description: 'Aprueba solicitudes emitidas, gestiona anulaciones y monitorea gastos.',
    ctaLabel: 'Revisar vales por autorizar',
    ctaPath: '/autorizar',
    allowedModules: ['panel', 'autorizar', 'anular', 'pdf', 'gastos'],
  },
  OPERADOR: {
    code: 'OPERADOR',
    label: 'Operador de Despacho',
    short: 'Operador',
    demoName: 'Luis Bances Torres',
    demoDni: '42334455',
    demoEmail: 'luis.bances@logistica360.com',
    gradient: 'from-teal-500 to-teal-600',
    badgeClass:
      'bg-teal-500/12 text-teal-700 ring-teal-500/25 dark:bg-teal-400/15 dark:text-teal-300',
    description: 'Registra galones despachados en grifo, cierra el vale y genera ticket automático.',
    ctaLabel: 'Atender vales autorizados',
    ctaPath: '/atencion',
    allowedModules: ['panel', 'atencion', 'pdf'],
  },
  CONTADOR: {
    code: 'CONTADOR',
    label: 'Contador',
    short: 'Contador',
    demoName: 'Ana Rojas Díaz',
    demoDni: '43445566',
    demoEmail: 'ana.rojas@logistica360.com',
    gradient: 'from-sky-500 to-sky-600',
    badgeClass:
      'bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:bg-sky-400/15 dark:text-sky-300',
    description: 'Liquida facturas comerciales por grifo, consulta conciliaciones y analiza costos.',
    ctaLabel: 'Asociar facturas pendientes',
    ctaPath: '/facturas',
    allowedModules: ['panel', 'facturas', 'pdf', 'gastos'],
  },
}

export const MODULE_OWNERS: Record<ModuleId, string> = {
  panel: 'Todos los roles',
  registrar: 'Chofer Operativo',
  autorizar: 'Jefe de Área',
  atencion: 'Operador de Despacho',
  facturas: 'Contador',
  anular: 'Jefe de Área',
  pdf: 'Todos los roles',
  gastos: 'Jefe de Área o Contador',
}

export function getRoleMeta(codCargo: string | undefined): RoleMeta {
  const key = (codCargo?.toUpperCase() || 'CHOFER') as CargoCodigo
  return ROLE_META[key] ?? ROLE_META.CHOFER
}

export function canAccessModule(user: AuthUser | null, moduleId: ModuleId): boolean {
  if (!user) return false
  if (Array.isArray(user.permisos) && user.permisos.length > 0) {
    return user.permisos.includes(moduleId)
  }
  return getRoleMeta(user.codCargo).allowedModules.includes(moduleId)
}

export function getInitials(nombreCompleto: string | undefined): string {
  if (!nombreCompleto) return 'U'
  return nombreCompleto
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || '')
    .join('')
}
