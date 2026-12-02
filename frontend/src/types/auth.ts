import type { CargoCodigo } from './catalogo'

export type ModuleId =
  | 'panel'
  | 'registrar'
  | 'autorizar'
  | 'atencion'
  | 'facturas'
  | 'anular'
  | 'pdf'
  | 'gastos'
  | 'antifraude'
  | 'admin'

export interface AuthUser {
  dni: string
  nombreCompleto: string
  correo: string
  codCargo: CargoCodigo | string
  nombreCargo: string
  permisos: ModuleId[]
}

export interface AuthResponse {
  mensaje: string
  token: string
  usuario: AuthUser
}

export interface LoginRequest {
  identificador: string
  password: string
}

export interface RegisterRequest {
  nombre: string
  apPaterno: string
  apMaterno?: string
  dni: string
  correo: string
  password: string
  codCargo: CargoCodigo
}
