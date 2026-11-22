import { requestJson } from './apiClient'
import type { CargoCodigo, CatalogoItem } from '@/types/catalogo'

const BASE = '/api/catalogos'

export const catalogosService = {
  listarZonales: () => requestJson<CatalogoItem[]>(`${BASE}/zonales`),

  listarLocalidades: (zonal: string) =>
    requestJson<CatalogoItem[]>(`${BASE}/localidades?zonal=${encodeURIComponent(zonal)}`),

  listarProveedores: () => requestJson<CatalogoItem[]>(`${BASE}/proveedores`),

  listarContratos: (proveedor: string) =>
    requestJson<CatalogoItem[]>(`${BASE}/contratos?proveedor=${encodeURIComponent(proveedor)}`),

  listarTrabajadores: (cargo?: CargoCodigo) =>
    requestJson<CatalogoItem[]>(
      cargo ? `${BASE}/trabajadores?cargo=${encodeURIComponent(cargo)}` : `${BASE}/trabajadores`,
    ),

  listarCentrosCosto: () => requestJson<CatalogoItem[]>(`${BASE}/centros-costo`),

  listarUnidades: () => requestJson<CatalogoItem[]>(`${BASE}/unidades`),

  listarSuministros: (contrato?: string) =>
    requestJson<CatalogoItem[]>(
      contrato
        ? `${BASE}/suministros?contrato=${encodeURIComponent(contrato)}`
        : `${BASE}/suministros`,
    ),
}
