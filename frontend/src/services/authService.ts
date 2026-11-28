import { requestJson } from './apiClient'
import type { AuthResponse, AuthUser, LoginRequest, RegisterRequest } from '@/types/auth'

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
}
