import {
  Ban,
  BarChart3,
  CheckCircle2,
  FilePlus2,
  FileText,
  Fuel,
  LayoutGrid,
  Receipt,
  Settings2,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react'
import type { ModuleId } from '@/types/auth'

export interface NavItem {
  id: ModuleId
  path: string
  label: string
  group: 'general' | 'ciclo' | 'control' | 'admin'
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
    tag: 'EMISIÓN · MAPA GPS Y QR',
    subtitle: 'Emisión de vales eligiendo el grifo más cercano con tarifas vigentes de contrato.',
    icon: FilePlus2,
  },
  {
    id: 'autorizar',
    path: '/autorizar',
    label: 'Autorizar vale',
    group: 'ciclo',
    tag: 'APROBACIÓN · FIRMA DIGITAL',
    subtitle: 'Aprobación individual o en lote con firma manuscrita digital y semáforo presupuestal.',
    icon: CheckCircle2,
  },
  {
    id: 'atencion',
    path: '/atencion',
    label: 'Registrar atención',
    group: 'ciclo',
    tag: 'DESPACHO EN GRIFO · ESCÁNER QR',
    subtitle: 'Escaneo QR antifraude, control de odómetro, evidencia fotográfica y ticket automático.',
    icon: Fuel,
  },
  {
    id: 'facturas',
    path: '/facturas',
    label: 'Asociar factura',
    group: 'control',
    tag: 'LIQUIDACIÓN CONTABLE',
    subtitle: 'Agrupación de vales atendidos por proveedor, consulta y exportación a Excel.',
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
    tag: 'COMPROBANTES CON QR',
    subtitle: 'Vista previa y descarga oficial A4 con código QR verificable y firma digital.',
    icon: FileText,
  },
  {
    id: 'gastos',
    path: '/gastos',
    label: 'Consultar gastos',
    group: 'control',
    tag: 'ANALÍTICA EJECUTIVA',
    subtitle: 'Indicadores, ahorro por contratos, mapa de consumo, Excel y reporte gerencial PDF.',
    icon: BarChart3,
  },
  {
    id: 'antifraude',
    path: '/antifraude',
    label: 'Control antifraude',
    group: 'admin',
    tag: 'INTELIGENCIA OPERATIVA',
    subtitle: 'Alertas de anomalías, rendimiento km/gal por vehículo y semáforo presupuestal.',
    icon: ShieldAlert,
  },
  {
    id: 'admin',
    path: '/admin',
    label: 'Administración',
    group: 'admin',
    tag: 'GOBIERNO · ROL ADMIN',
    subtitle: 'Gestión de usuarios y roles, grifos en mapa GPS, unidades móviles y auditoría.',
    icon: Settings2,
  },
]
