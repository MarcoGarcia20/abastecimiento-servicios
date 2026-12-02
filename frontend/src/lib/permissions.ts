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
  ADMIN: {
    code: 'ADMIN',
    label: 'Administrador del Sistema',
    short: 'Admin',
    demoName: 'Marco García Admin',
    demoDni: '40000001',
    demoEmail: 'admin@logistica360.com',
    gradient: 'from-violet-600 via-orange-600 to-amber-500',
    badgeClass:
      'bg-violet-500/12 text-violet-700 ring-violet-500/25 dark:bg-violet-400/15 dark:text-violet-300',
    description:
      'Acceso total a todos los módulos operativos, gestión de usuarios/roles, grifos en mapa y auditoría.',
    ctaLabel: 'Abrir centro de administración',
    ctaPath: '/admin',
    allowedModules: [
      'panel',
      'registrar',
      'autorizar',
      'atencion',
      'facturas',
      'anular',
      'pdf',
      'gastos',
      'antifraude',
      'admin',
    ],
  },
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
    description:
      'Emite vales eligiendo el grifo más cercano en el mapa GPS, presenta su QR y descarga el PDF.',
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
    description:
      'Aprueba solicitudes (individual o en lote con firma digital), controla alertas antifraude y presupuestos.',
    ctaLabel: 'Revisar vales por autorizar',
    ctaPath: '/autorizar',
    allowedModules: ['panel', 'autorizar', 'anular', 'pdf', 'gastos', 'antifraude'],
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
    description:
      'Escanea el QR del vale con cámara, registra galones reales, odómetro y foto del surtidor.',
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
    description:
      'Liquida facturas comerciales por grifo, exporta a Excel, audita presupuestos y analiza costos.',
    ctaLabel: 'Asociar facturas pendientes',
    ctaPath: '/facturas',
    allowedModules: ['panel', 'facturas', 'pdf', 'gastos', 'antifraude'],
  },
}

export const MODULE_OWNERS: Record<ModuleId, string> = {
  panel: 'Todos los roles',
  registrar: 'Chofer Operativo o Administrador',
  autorizar: 'Jefe de Área o Administrador',
  atencion: 'Operador de Despacho o Administrador',
  facturas: 'Contador o Administrador',
  anular: 'Jefe de Área o Administrador',
  pdf: 'Todos los roles',
  gastos: 'Jefe de Área, Contador o Administrador',
  antifraude: 'Jefe de Área, Contador o Administrador',
  admin: 'Administrador del Sistema',
}

export function getRoleMeta(codCargo: string | undefined): RoleMeta {
  const key = (codCargo?.toUpperCase() || 'CHOFER') as CargoCodigo
  return ROLE_META[key] ?? ROLE_META.CHOFER
}

export function canAccessModule(user: AuthUser | null, moduleId: ModuleId): boolean {
  if (!user) return false
  if (user.codCargo?.toUpperCase() === 'ADMIN') return true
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
