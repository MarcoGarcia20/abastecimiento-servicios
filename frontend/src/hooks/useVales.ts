import { useQuery, useQueryClient } from '@tanstack/react-query'
import { valesService } from '@/services/valesService'
import { catalogosService } from '@/services/catalogosService'

export function useVales() {
  return useQuery({
    queryKey: ['vales'],
    queryFn: valesService.listarTodos,
    staleTime: 15_000,
  })
}

export function usePendientesFactura() {
  return useQuery({
    queryKey: ['vales', 'pendientes-factura'],
    queryFn: valesService.listarPendientesFactura,
    staleTime: 10_000,
  })
}

export function useCatalogosMaestros() {
  const zonales = useQuery({
    queryKey: ['catalogos', 'zonales'],
    queryFn: catalogosService.listarZonales,
    staleTime: 5 * 60_000,
  })
  const proveedores = useQuery({
    queryKey: ['catalogos', 'proveedores'],
    queryFn: catalogosService.listarProveedores,
    staleTime: 5 * 60_000,
  })
  const choferes = useQuery({
    queryKey: ['catalogos', 'trabajadores', 'CHOFER'],
    queryFn: () => catalogosService.listarTrabajadores('CHOFER'),
    staleTime: 5 * 60_000,
  })
  const jefes = useQuery({
    queryKey: ['catalogos', 'trabajadores', 'JEFE'],
    queryFn: () => catalogosService.listarTrabajadores('JEFE'),
    staleTime: 5 * 60_000,
  })
  const centros = useQuery({
    queryKey: ['catalogos', 'centros-costo'],
    queryFn: catalogosService.listarCentrosCosto,
    staleTime: 5 * 60_000,
  })
  const unidades = useQuery({
    queryKey: ['catalogos', 'unidades'],
    queryFn: catalogosService.listarUnidades,
    staleTime: 5 * 60_000,
  })

  return { zonales, proveedores, choferes, jefes, centros, unidades }
}

export function useInvalidateVales() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['vales'] })
}
