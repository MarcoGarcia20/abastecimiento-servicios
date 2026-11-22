import type { ApiErrorPayload } from '@/types/catalogo'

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
  let response: Response

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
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
