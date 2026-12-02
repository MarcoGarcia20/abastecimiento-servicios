import { ApiError, getAuthToken, requestJson } from './apiClient'
import type { CargoCodigo, GrifoMapa } from '@/types/catalogo'
import type {
  AlertasResumen,
  AnaliticaAvanzada,
  AuditoriaEvento,
  NotificacionesResponse,
  PresupuestoCentro,
  RendimientoUnidad,
  UsuarioAdmin,
  VerificacionPublica,
} from '@/types/pro'

export const proService = {
  verificarPublico: (codigoVale: string) =>
    requestJson<VerificacionPublica>(`/api/public/verificar/${encodeURIComponent(codigoVale.trim())}`),

  listarGrifosMapa: () => requestJson<GrifoMapa[]>('/api/catalogos/grifos-mapa'),

  obtenerAlertas: () => requestJson<AlertasResumen>('/api/inteligencia/alertas'),

  obtenerRendimientoFlota: () =>
    requestJson<RendimientoUnidad[]>('/api/inteligencia/rendimiento-flota'),

  obtenerPresupuestos: (anio?: number, mes?: number | null) => {
    const params = new URLSearchParams()
    if (anio) params.set('anio', String(anio))
    if (mes) params.set('mes', String(mes))
    const qs = params.toString()
    return requestJson<PresupuestoCentro[]>(`/api/inteligencia/presupuestos${qs ? `?${qs}` : ''}`)
  },

  obtenerNotificaciones: () =>
    requestJson<NotificacionesResponse>('/api/inteligencia/notificaciones'),

  obtenerAnaliticaAvanzada: (anio: number, mes?: number | null) =>
    requestJson<AnaliticaAvanzada>(
      mes
        ? `/api/inteligencia/analitica-avanzada?anio=${anio}&mes=${mes}`
        : `/api/inteligencia/analitica-avanzada?anio=${anio}`,
    ),

  descargarReporteEjecutivoPdf: async (anio: number, mes?: number | null): Promise<Blob> => {
    const token = getAuthToken()
    const url = mes
      ? `/api/vales/consultas/reporte-ejecutivo-pdf?anio=${anio}&mes=${mes}`
      : `/api/vales/consultas/reporte-ejecutivo-pdf?anio=${anio}`
    const response = await fetch(url, {
      headers: {
        Accept: 'application/pdf',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}))
      throw new ApiError(payload?.mensaje || 'No se pudo generar el reporte ejecutivo PDF', response.status)
    }
    return response.blob()
  },

  // === Administración (ADMIN) ===
  listarUsuarios: () => requestJson<UsuarioAdmin[]>('/api/admin/usuarios'),

  editarUsuario: (
    dni: string,
    payload: {
      nombre: string
      apPaterno: string
      apMaterno?: string
      correo: string
      codCargo: CargoCodigo
      centroCosto?: string
    },
  ) =>
    requestJson<{ mensaje: string }>(`/api/admin/usuarios/${encodeURIComponent(dni)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  cambiarRolUsuario: (dni: string, codCargo: CargoCodigo) =>
    requestJson<{ mensaje: string }>(`/api/admin/usuarios/${encodeURIComponent(dni)}/rol`, {
      method: 'PUT',
      body: JSON.stringify({ codCargo }),
    }),

  cambiarEstadoUsuario: (dni: string, activo: boolean) =>
    requestJson<{ mensaje: string }>(`/api/admin/usuarios/${encodeURIComponent(dni)}/estado`, {
      method: 'PUT',
      body: JSON.stringify({ activo }),
    }),

  restablecerPassword: (dni: string, password: string) =>
    requestJson<{ mensaje: string }>(`/api/admin/usuarios/${encodeURIComponent(dni)}/password`, {
      method: 'PUT',
      body: JSON.stringify({ password }),
    }),

  guardarProveedor: (payload: {
    codProveedor: string
    razonSocial: string
    direccion: string
    latitud: number
    longitud: number
    codZonal: string
    codLocalidad: string
  }) =>
    requestJson<unknown>('/api/admin/proveedores', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  crearUnidadMovil: (payload: {
    descripcion: string
    tipoVehiculo: string
    placa: string
  }) =>
    requestJson<unknown>('/api/admin/unidades', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  actualizarPresupuesto: (codigoCentro: string, presupuestoMensual: number) =>
    requestJson<unknown>(`/api/admin/centros-costo/${encodeURIComponent(codigoCentro)}/presupuesto`, {
      method: 'PUT',
      body: JSON.stringify({ presupuestoMensual }),
    }),

  listarAuditoria: () => requestJson<AuditoriaEvento[]>('/api/admin/auditoria'),
}
