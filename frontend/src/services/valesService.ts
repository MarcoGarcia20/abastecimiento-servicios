import { ApiError, getAuthToken, requestJson } from './apiClient'
import type {
  AnularValeRequest,
  AnularValeResponse,
  AsociarFacturaRequest,
  AsociarFacturaResponse,
  AutorizarLoteRequest,
  AutorizarLoteResponse,
  AutorizarValeRequest,
  AutorizarValeResponse,
  GastoConsulta,
  RegistrarAtencionRequest,
  RegistrarAtencionResponse,
  RegistroValeRequest,
  RegistroValeResponse,
  Vale,
} from '@/types/vale'

const BASE = '/api/vales'

export const valesService = {
  listarTodos: () => requestJson<Vale[]>(BASE),

  obtenerPorCodigo: (codigoVale: string) =>
    requestJson<Vale>(`${BASE}/${encodeURIComponent(codigoVale)}`),

  listarPendientesFactura: () => requestJson<Vale[]>(`${BASE}/pendientes-factura`),

  listarPorFactura: (codigoFactura: number) =>
    requestJson<Vale[]>(`${BASE}/factura/${codigoFactura}`),

  registrarVale: (payload: RegistroValeRequest) =>
    requestJson<RegistroValeResponse>(`${BASE}/registrar`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  autorizarVale: (payload: AutorizarValeRequest) =>
    requestJson<AutorizarValeResponse>(`${BASE}/autorizar`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  autorizarLote: (payload: AutorizarLoteRequest) =>
    requestJson<AutorizarLoteResponse>(`${BASE}/autorizar-lote`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  registrarAtencion: (payload: RegistrarAtencionRequest) =>
    requestJson<RegistrarAtencionResponse>(`${BASE}/registrar-atencion`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  asociarFactura: (payload: AsociarFacturaRequest) =>
    requestJson<AsociarFacturaResponse>(`${BASE}/asociar-factura`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  desasociarFactura: (codigoVale: string) =>
    requestJson<Vale>(`${BASE}/${encodeURIComponent(codigoVale)}/factura`, {
      method: 'DELETE',
    }),

  anularVale: (payload: AnularValeRequest) =>
    requestJson<AnularValeResponse>(`${BASE}/anular`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  consultarGastosAnuales: (anio: number) =>
    requestJson<GastoConsulta>(`${BASE}/consultas/gastos/anual/${anio}`),

  consultarGastosMensuales: (anio: number) =>
    requestJson<GastoConsulta[]>(`${BASE}/consultas/gastos/mensual/${anio}`),

  consultarGastosPorSuministro: (anio: number, mes?: number | null) =>
    requestJson<GastoConsulta[]>(
      mes
        ? `${BASE}/consultas/gastos/suministros/${anio}?mes=${mes}`
        : `${BASE}/consultas/gastos/suministros/${anio}`,
    ),

  descargarPdfBlob: async (codigoVale: string): Promise<Blob> => {
    const token = getAuthToken()
    const response = await fetch(`${BASE}/${encodeURIComponent(codigoVale.trim())}/pdf`, {
      headers: {
        Accept: 'application/pdf',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}))
      throw new ApiError(
        payload?.mensaje || `No se pudo generar el PDF para el vale ${codigoVale}`,
        response.status,
      )
    }
    return response.blob()
  },
}
