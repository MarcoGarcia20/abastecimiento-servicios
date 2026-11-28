import type { ApiErrorPayload } from '@/types/catalogo'

const TOKEN_STORAGE_KEY = 'logistica360-token'

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token)
    else localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignorar restricciones de almacenamiento
  }
}

export class ApiError extends Error {
  status: number
  payload?: ApiErrorPayload

  constructor(message: string, status: number, payload?: ApiErrorPayload) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken()
  let response: Response

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor del sistema. Verifica que la aplicación esté en ejecución.',
      0,
    )
  }

  const contentType = response.headers.get('content-type') ?? ''
  const data = contentType.includes('json')
    ? ((await response.json()) as unknown)
    : await response.text()

  if (!response.ok) {
    if (response.status === 401 && !url.includes('/api/auth/login')) {
      window.dispatchEvent(new CustomEvent('logistica360:unauthorized'))
    }

    const errPayload = (typeof data === 'object' && data !== null ? data : {}) as ApiErrorPayload
    const fieldErrors = errPayload.erroresValidacion
      ? Object.values(errPayload.erroresValidacion).join('. ')
      : ''
    const message =
      [errPayload.mensaje || `No se pudo procesar la solicitud (${response.status})`, fieldErrors]
        .filter(Boolean)
        .join(' — ') || 'No se pudo completar la operación.'

    throw new ApiError(message, response.status, errPayload)
  }

  return data as T
}
