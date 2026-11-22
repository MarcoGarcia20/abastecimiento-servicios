import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function moneda(value: number | string | null | undefined): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))
}

export function numero(value: number | string | null | undefined): string {
  return Number(value || 0).toFixed(2)
}

export function fechaHora(value: string | null | undefined): string {
  if (!value) return 'No registrada'
  const clean = String(value).replace('T', ' ').slice(0, 16)
  return clean
}

export function fechaDetallada(value: string | null | undefined): string {
  if (!value) return 'Pendiente'
  return String(value).replace('T', ' · ').slice(0, 21)
}

export interface EstadoMeta {
  codigo: number
  label: string
  descripcion: string
  tone: 'amber' | 'blue' | 'emerald' | 'rose'
}

export const ESTADO_META: Record<number, EstadoMeta> = {
  0: {
    codigo: 0,
    label: 'Emitido',
    descripcion: 'Generado por Chofer · Pendiente de autorización',
    tone: 'amber',
  },
  1: {
    codigo: 1,
    label: 'Autorizado',
    descripcion: 'Aprobado por Jefe · Listo para despacho en grifo',
    tone: 'blue',
  },
  3: {
    codigo: 3,
    label: 'Usado',
    descripcion: 'Atendido y cerrado con ticket automático',
    tone: 'emerald',
  },
  4: {
    codigo: 4,
    label: 'Anulado',
    descripcion: 'Cancelado antes de atención',
    tone: 'rose',
  },
}

export function getEstadoMeta(estado: number | null | undefined): EstadoMeta {
  const n = Number(estado)
  return (
    ESTADO_META[n] ?? {
      codigo: n,
      label: 'Desconocido',
      descripcion: 'Estado sin definir',
      tone: 'amber',
    }
  )
}

export const MESES_CORTOS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
]

export const MESES_LARGOS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]
