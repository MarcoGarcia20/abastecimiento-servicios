export type CargoCodigo = 'ADMIN' | 'CHOFER' | 'JEFE' | 'OPERADOR' | 'CONTADOR'

export interface CatalogoItem {
  codigo: string
  nombre: string
  extra?: string | null
  precio?: number | null
}

export interface TarifaGrifo {
  idSuministro: string
  descripcion: string
  precio: number
  esContrato: boolean
}

export interface GrifoMapa {
  codProveedor: string
  razonSocial: string
  direccion?: string | null
  latitud?: number | null
  longitud?: number | null
  codZonal: string
  codLocalidad: string
  codContrato: string
  totalVales: number
  totalGasto: number
  tarifas: TarifaGrifo[]
}

export interface ApiErrorPayload {
  timestamp?: string
  status?: number
  error?: string
  mensaje?: string
  ruta?: string
  erroresValidacion?: Record<string, string>
}
