export type CargoCodigo = 'CHOFER' | 'JEFE' | 'OPERADOR' | 'CONTADOR'

export interface CatalogoItem {
  codigo: string
  nombre: string
  extra?: string | null
  precio?: number | null
}

export interface ApiErrorPayload {
  timestamp?: string
  status?: number
  error?: string
  mensaje?: string
  ruta?: string
  erroresValidacion?: Record<string, string>
}
