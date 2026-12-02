import { requestJson } from './apiClient'
import type { AuthResponse, AuthUser, LoginRequest, RegisterRequest } from '@/types/auth'
import type { PerfilDetallado } from '@/types/pro'

const BASE = '/api/auth'

export const authService = {
  login: (payload: LoginRequest) =>
    requestJson<AuthResponse>(`${BASE}/login`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: RegisterRequest) =>
    requestJson<AuthResponse>(`${BASE}/register`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => requestJson<AuthUser>(`${BASE}/me`),

  obtenerPerfil: () => requestJson<PerfilDetallado>(`${BASE}/perfil`),

  actualizarPerfil: (payload: {
    nombre: string
    apPaterno: string
    apMaterno?: string
    correo: string
  }) =>
    requestJson<AuthUser>(`${BASE}/perfil`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  cambiarPassword: (payload: { passwordActual: string; passwordNueva: string }) =>
    requestJson<{ mensaje: string }>(`${BASE}/password`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
}
