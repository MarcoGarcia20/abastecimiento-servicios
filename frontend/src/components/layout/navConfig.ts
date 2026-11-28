import {
  Ban,
  BarChart3,
  CheckCircle2,
  FilePlus2,
  FileText,
  Fuel,
  LayoutGrid,
  Receipt,
  type LucideIcon,
} from 'lucide-react'
import type { ModuleId } from '@/types/auth'

export interface NavItem {
  id: ModuleId
  path: string
  label: string
  group: 'general' | 'ciclo' | 'control'
  tag: string
  subtitle: string
  icon: LucideIcon
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'panel',
    path: '/panel',
    label: 'Panel principal',
    group: 'general',
    tag: 'VISIÓN GENERAL',
    subtitle: 'Monitoreo ejecutivo de vales, operaciones de flota y consumo de combustible.',
    icon: LayoutGrid,
  },
  {
    id: 'registrar',
    path: '/registrar',
    label: 'Registrar vale',
    group: 'ciclo',
    tag: 'EMISIÓN · CHOFER OPERATIVO',
    subtitle: 'Emisión de vales con tarifas vigentes de contrato o lista de precios.',
    icon: FilePlus2,
  },
  {
    id: 'autorizar',
    path: '/autorizar',
    label: 'Autorizar vale',
    group: 'ciclo',
    tag: 'APROBACIÓN · JEFATURA',
    subtitle: 'Aprobación única de vales emitidos por un Jefe de Área autorizado.',
    icon: CheckCircle2,
  },
  {
    id: 'atencion',
    path: '/atencion',
    label: 'Registrar atención',
    group: 'ciclo',
    tag: 'DESPACHO EN GRIFO',
    subtitle: 'Registro del consumo real con emisión automática de ticket de atención.',
    icon: Fuel,
  },
  {
    id: 'facturas',
    path: '/facturas',
    label: 'Asociar factura',
    group: 'control',
    tag: 'LIQUIDACIÓN CONTABLE',
    subtitle: 'Agrupación de vales atendidos por proveedor y consulta de facturas.',
    icon: Receipt,
  },
  {
    id: 'anular',
    path: '/anular',
    label: 'Anular vale',
    group: 'control',
    tag: 'CONTROL DE ANULACIONES',
    subtitle: 'Anulación controlada de vales no utilizados con registro de motivo.',
    icon: Ban,
  },
  {
    id: 'pdf',
    path: '/pdf',
    label: 'Generar PDF',
    group: 'control',
    tag: 'COMPROBANTES OFICIALES',
    subtitle: 'Vista previa y descarga oficial en formato A4 del vale de combustible.',
    icon: FileText,
  },
  {
    id: 'gastos',
    path: '/gastos',
    label: 'Consultar gastos',
    group: 'control',
    tag: 'ANALÍTICA DE CONSUMO',
    subtitle: 'Indicadores ejecutivos de gasto real por año, mes y tipo de combustible.',
    icon: BarChart3,
  },
]
