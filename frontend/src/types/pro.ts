export interface VerificacionPublica {
  autentico: boolean
  codigoVale: string
  estadoVale?: number
  descripcionEstado?: string
  codProveedor?: string
  proveedorNombre?: string
  proveedorDireccion?: string | null
  nroContrato?: string
  idSuministro?: string
  suministroNombre?: string
  cantidadEmitida?: number
  cantidadConsumida?: number | null
  precio?: number
  precioReal?: number | null
  importe?: number | null
  ticket?: string | null
  codigoFactura?: number | null
  codigoUnidad?: number
  kilometraje?: number | null
  fechaEmision?: string | null
  fechaAutorizacion?: string | null
  fechaConsumo?: string | null
  fechaAnulacion?: string | null
  observacionAnulacion?: string | null
  tieneFirmaDigital?: boolean
  huellaDigital?: string
  mensaje: string
}

export interface AlertaAntifraude {
  id: string
  tipo: 'DOBLE_ABASTECIMIENTO' | 'SOBREGASTO_ATIPICO' | 'FUGA_SIN_CONTRATO' | 'VALE_ESTANCADO'
  severidad: 'ALTA' | 'MEDIA'
  codigoVale: string
  titulo: string
  detalle: string
  montoImpacto: number
  fecha: string | null
}

export interface AlertasResumen {
  totalAlertas: number
  severidadAlta: number
  severidadMedia: number
  ahorroPerdidoEstimado: number
  alertas: AlertaAntifraude[]
}

export interface RendimientoUnidad {
  codigoUnidad: number
  placa: string
  descripcion: string
  tipoVehiculo: string
  cantidadVales: number
  totalGalones: number
  totalGasto: number
  kmInicial: number | null
  kmActual: number | null
  kmRecorridos: number
  kmPorGalon: number
  estadoEficiencia: 'OPTIMO' | 'MODERADO' | 'REVISAR' | 'SIN_DATOS'
}

export interface PresupuestoCentro {
  codCentroCosto: string
  descripcion: string
  presupuestoMensual: number
  gastoActual: number
  disponible: number
  porcentajeUso: number
  semaforo: 'VERDE' | 'AMBAR' | 'ROJO'
  cantidadVales: number
}

export interface NotificacionItem {
  id: string
  tipo: string
  prioridad: 'ALTA' | 'MEDIA' | 'NORMAL'
  titulo: string
  detalle: string
  ruta: string
  fecha: string | null
}

export interface NotificacionesResponse {
  total: number
  actualizadoEn: string
  notificaciones: NotificacionItem[]
}

export interface AnaliticaAvanzada {
  ahorroContratos: number
  porProveedor: Array<{
    cod_proveedor: string
    razon_social: string
    direccion: string | null
    latitud: number | null
    longitud: number | null
    vales: number
    galones: number
    importe: number
  }>
  topUnidades: Array<{
    codigo: number
    placa: string
    descripcion: string
    tipo_vehiculo: string
    vales: number
    galones: number
    importe: number
  }>
}

export interface UsuarioAdmin {
  id_usuario: number
  dni: string
  correo: string
  activo: boolean
  fecha_registro: string
  ultimo_acceso: string | null
  cod_cargo: string
  centro_costo?: string
  nombre_cargo: string
  nombre?: string
  ap_paterno?: string
  ap_materno?: string
  nombre_completo: string
}

export interface PerfilDetallado {
  dni: string
  nombre: string
  apPaterno: string
  apMaterno: string
  nombreCompleto: string
  correo: string
  codCargo: string
  nombreCargo: string
  centroCosto: string | null
  fechaRegistro: string
  ultimoAcceso: string | null
  permisos: string[]
}

export interface AuditoriaEvento {
  idAuditoria: number
  fechaEvento: string
  usuarioDni: string | null
  usuarioNombre: string | null
  rol: string | null
  accion: string
  entidad: string
  entidadId: string | null
  detalle: string | null
}
