export type EstadoValeCodigo = 0 | 1 | 3 | 4

export interface Vale {
  codigoVale: string
  codZonal: string
  codLocalidad: string
  codProveedor: string
  nroContrato: string | null
  codTrabajador: string
  fechaEmision: string
  idSuministro: string
  cantidadEmitida: number
  precio: number
  codCentrocosto: string
  codigoUnidad: number
  estadoVale: EstadoValeCodigo | number
  observacion: string | null
  fechaConsumo: string | null
  cantidadConsumida: number | null
  precioReal: number | null
  importe: number | null
  ticket: string | null
  estadoComprobante: boolean | null
  usuario: string | null
  usuarioAutoriza: string | null
  fechaAutorizacion: string | null
  fechaOperacionAutorizacion: string | null
  codigoFactura: number | null
  fechaAnulacion: string | null
  observacionAnulacion: string | null
  estado: boolean
  kilometraje?: number | null
  firmaChofer?: string | null
  firmaAutorizador?: string | null
  evidenciaFoto?: string | null
}

export interface RegistroValeRequest {
  codZonal: string
  codLocalidad: string
  codProveedor: string
  nroContrato: string | null
  codTrabajador: string
  idSuministro: string
  cantidadEmitida: number
  precio?: number | null
  codCentrocosto: string
  codigoUnidad: number
  observacion?: string
  firmaChofer?: string | null
}

export interface RegistroValeResponse {
  mensaje: string
  codigoVale: string
  estadoVale: number
  fechaEmision: string
  cantidadEmitida: number
  precio: number
}

export interface AutorizarValeRequest {
  codigoVale: string
  dniAutorizador: string
  firmaAutorizador?: string | null
}

export interface AutorizarLoteRequest {
  codigosVales: string[]
  dniAutorizador: string
  firmaAutorizador?: string | null
}

export interface AutorizarLoteResponse {
  mensaje: string
  cantidadAutorizados: number
  usuarioAutoriza: string
  codigosAutorizados: string[]
}

export interface AutorizarValeResponse {
  mensaje: string
  codigoVale: string
  estadoAnterior: number
  estadoActual: number
  descripcionEstado: string
  usuarioAutoriza: string
  fechaEmision: string
  fechaAutorizacion: string
}

export interface RegistrarAtencionRequest {
  codigoVale: string
  cantidadConsumida: number
  precioReal?: number | null
  kilometraje?: number | null
  evidenciaFoto?: string | null
}

export interface RegistrarAtencionResponse {
  mensaje: string
  codigoVale: string
  estadoAnterior: number
  estadoActual: number
  cantidadEmitida: number
  cantidadConsumida: number
  precioReal: number
  importe: number
  ticket: string
  estadoComprobante: boolean
  fechaConsumo: string
  fechaOperacionAutorizacion: string
}

export interface AsociarFacturaRequest {
  codigoFactura: number
  codigosVales: string[]
}

export interface AsociarFacturaResponse {
  mensaje: string
  codigoFactura: number
  cantidadVales: number
  montoTotalFacturado: number
  codigosValesAsociados: string[]
  vales: Vale[]
}

export interface AnularValeRequest {
  codigoVale: string
  observacionAnulacion: string
}

export interface AnularValeResponse {
  mensaje: string
  codigoVale: string
  estadoAnterior: number
  estadoActual: number
  descripcionEstado: string
  observacionAnulacion: string
  fechaAnulacion: string
}

export interface GastoConsulta {
  anio: number
  mes: number | null
  idSuministro: string | null
  cantidadVales: number
  galonesConsumidos: number
  importeTotal: number
}
