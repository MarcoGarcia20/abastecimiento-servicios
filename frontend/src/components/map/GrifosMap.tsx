import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { LocateFixed, MapPin, Navigation, Sparkles, Tag } from 'lucide-react'
import type { GrifoMapa } from '@/types/catalogo'
import { Button } from '@/components/ui/Primitives'
import { cn, moneda } from '@/lib/formatters'

const PIURA_CENTER: [number, number] = [-5.1945, -80.6328]

function shortGrifoName(razonSocial: string): string {
  const clean = razonSocial
    .replace(/\b(S\.?A\.?C\.?|S\.?R\.?L\.?|S\.?C\.?R\.?LTDA\.?|SOCIEDAD ANONIMA CERRADA\.?)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
  return clean.length > 22 ? `${clean.slice(0, 21).trim()}…` : clean
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function escapeHtml(text: string | null | undefined): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function createPinIcon(color: string, active: boolean, label?: string) {
  return L.divIcon({
    className: 'logistica-map-pin',
    iconSize: [active ? 34 : 28, active ? 34 : 28],
    iconAnchor: [active ? 17 : 14, active ? 34 : 28],
    html: `
      <div style="position:relative;display:flex;align-items:center;justify-content:center;width:${active ? 34 : 28}px;height:${active ? 34 : 28}px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:2.5px solid #ffffff;box-shadow:0 6px 16px rgba(0,0,0,0.32);">
        <div style="width:${active ? 10 : 8}px;height:${active ? 10 : 8}px;border-radius:999px;background:#ffffff;transform:rotate(45deg);"></div>
      </div>
      ${label ? `<div style="position:absolute;top:-22px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#14171F;color:#fff;font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;box-shadow:0 3px 10px rgba(0,0,0,0.28);">${label}</div>` : ''}
    `,
  })
}

interface GrifosMapProps {
  grifos: GrifoMapa[]
  mode?: 'select' | 'analytics' | 'pick'
  selectedProveedor?: string
  pickedCoords?: { lat: number; lng: number } | null
  onSelectGrifo?: (grifo: GrifoMapa) => void
  onPickCoords?: (coords: { lat: number; lng: number }) => void
  heightClass?: string
}

export function GrifosMap({
  grifos,
  mode = 'select',
  selectedProveedor,
  pickedCoords,
  onSelectGrifo,
  onPickCoords,
  heightClass = 'h-72 sm:h-80',
}: GrifosMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerGroupRef = useRef<L.LayerGroup | null>(null)

  const [userPos, setUserPos] = useState<[number, number] | null>(null)
  const [locating, setLocating] = useState(false)
  const [gpsStatus, setGpsStatus] = useState<string | null>(null)
  const [sizeTick, setSizeTick] = useState(0)

  const validGrifos = useMemo(
    () => grifos.filter((g) => g.latitud != null && g.longitud != null),
    [grifos],
  )

  const enriched = useMemo(() => {
    const refPos = userPos ?? PIURA_CENTER
    return validGrifos.map((g) => {
      const distKm = haversineKm(refPos[0], refPos[1], Number(g.latitud), Number(g.longitud))
      const minPrecio =
        g.tarifas.length > 0 ? Math.min(...g.tarifas.map((t) => Number(t.precio))) : null
      return { ...g, distKm, minPrecio }
    })
  }, [validGrifos, userPos])

  const masCercano = useMemo(() => {
    if (enriched.length === 0) return null
    return [...enriched].sort((a, b) => a.distKm - b.distKm)[0]
  }, [enriched])

  const mejorTarifa = useMemo(() => {
    const withPrice = enriched.filter((g) => g.minPrecio != null)
    if (withPrice.length === 0) return null
    return [...withPrice].sort((a, b) => (a.minPrecio ?? 999) - (b.minPrecio ?? 999))[0]
  }, [enriched])

  // Inicializar mapa Leaflet (con corrección de tamaño para celulares y secciones animadas)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const container = containerRef.current
    const map = L.map(container, {
      center: PIURA_CENTER,
      zoom: 11,
      scrollWheelZoom: false,
      zoomControl: true,
    })

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
      keepBuffer: 4,
      updateWhenIdle: false,
    }).addTo(map)

    layerGroupRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    // Recalcular tamaño cuando el contenedor termina de desplegarse o cambia (móvil, rotación, teclado)
    let resizeTimer: number | null = null
    const refreshSize = () => {
      if (!mapRef.current) return
      mapRef.current.invalidateSize({ animate: false })
      setSizeTick((t) => t + 1)
    }
    const scheduleRefresh = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(refreshSize, 120)
    }

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleRefresh) : null
    observer?.observe(container)
    window.addEventListener('orientationchange', scheduleRefresh)
    window.addEventListener('resize', scheduleRefresh)

    const t1 = window.setTimeout(refreshSize, 250)
    const t2 = window.setTimeout(refreshSize, 700)
    const t3 = window.setTimeout(refreshSize, 1400)

    return () => {
      observer?.disconnect()
      window.removeEventListener('orientationchange', scheduleRefresh)
      window.removeEventListener('resize', scheduleRefresh)
      if (resizeTimer) window.clearTimeout(resizeTimer)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      map.remove()
      mapRef.current = null
      layerGroupRef.current = null
    }
  }, [])

  // Listener de clic en modo "pick" (Admin creando grifo)
  useEffect(() => {
    const map = mapRef.current
    if (!map || mode !== 'pick' || !onPickCoords) return

    const handler = (e: L.LeafletMouseEvent) => {
      onPickCoords({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      })
    }
    map.on('click', handler)
    return () => {
      map.off('click', handler)
    }
  }, [mode, onPickCoords])

  // Renderizar marcadores o burbujas de consumo
  useEffect(() => {
    const map = mapRef.current
    const group = layerGroupRef.current
    if (!map || !group) return

    group.clearLayers()

    // Pin de ubicación GPS del usuario
    if (userPos) {
      L.circleMarker(userPos, {
        radius: 8,
        fillColor: '#0284C7',
        color: '#ffffff',
        weight: 3,
        fillOpacity: 1,
      })
        .bindPopup('<strong>Tu ubicación actual (GPS)</strong>')
        .addTo(group)
    }

    // Pin seleccionado manualmente en modo pick
    if (mode === 'pick' && pickedCoords) {
      L.marker([pickedCoords.lat, pickedCoords.lng], {
        icon: createPinIcon('#7C3AED', true, 'Nuevo grifo'),
      })
        .bindPopup(`Ubicación elegida:<br/>${pickedCoords.lat}, ${pickedCoords.lng}`)
        .addTo(group)
    }

    const maxGasto = Math.max(1, ...enriched.map((g) => Number(g.totalGasto || 0)))

    enriched.forEach((g) => {
      const lat = Number(g.latitud)
      const lng = Number(g.longitud)
      const isSelected = g.codProveedor === selectedProveedor
      const isNearest = masCercano?.codProveedor === g.codProveedor

      if (mode === 'analytics') {
        const gasto = Number(g.totalGasto || 0)
        const radius = 10 + (gasto / maxGasto) * 24
        const circle = L.circleMarker([lat, lng], {
          radius,
          fillColor: gasto > 0 ? '#EA580C' : '#94A3B8',
          color: '#FFFFFF',
          weight: 2,
          fillOpacity: 0.72,
        })
        circle.bindPopup(`
          <div style="font-family:Inter,sans-serif;font-size:12px;min-width:170px;">
            <div style="font-weight:800;color:#14171F;">${escapeHtml(g.razonSocial)}</div>
            <div style="color:#64748b;font-size:11px;margin-top:2px;">${escapeHtml(g.direccion || 'Piura')}</div>
            <div style="margin-top:6px;padding-top:6px;border-top:1px solid #e2e8f0;">
              <strong>Gasto:</strong> <span style="color:#EA580C;font-weight:700;">${escapeHtml(moneda(gasto))}</span><br/>
              <strong>Vales atendidos:</strong> ${Number(g.totalVales) || 0}
            </div>
          </div>
        `)
        circle.addTo(group)
        return
      }

      const pinColor = isSelected ? '#0D9488' : isNearest ? '#EA580C' : '#334155'
      const tag = isSelected
        ? 'Seleccionado'
        : isNearest && mode === 'select'
          ? `Más cercano · ${g.distKm.toFixed(1)} km`
          : undefined

      const tarifasHtml = g.tarifas
        .map(
          (t) =>
            `<div style="display:flex;justify-content:space-between;gap:12px;font-size:11px;">
              <span>${escapeHtml(t.idSuministro)}</span>
              <strong>S/ ${Number(t.precio).toFixed(2)}</strong>
            </div>`,
        )
        .join('')

      const marker = L.marker([lat, lng], {
        icon: createPinIcon(pinColor, isSelected || isNearest, tag),
      })

      marker.bindPopup(`
        <div style="font-family:Inter,sans-serif;font-size:12px;min-width:190px;">
          <div style="font-weight:800;color:#14171F;">${escapeHtml(g.razonSocial)}</div>
          <div style="color:#64748b;font-size:11px;margin-top:2px;">${escapeHtml(g.direccion || 'Piura')}</div>
          <div style="margin-top:4px;font-size:11px;color:#0D9488;font-weight:700;">
            ${g.codContrato !== 'S/C' ? `Contrato ${escapeHtml(g.codContrato)}` : 'Sin contrato (Lista)'} · ${g.distKm.toFixed(1)} km
          </div>
          <div style="margin-top:6px;padding-top:6px;border-top:1px solid #e2e8f0;">
            ${tarifasHtml}
          </div>
        </div>
      `)

      if (mode === 'select' && onSelectGrifo) {
        marker.on('click', () => {
          onSelectGrifo(g)
        })
      }

      marker.addTo(group)
    })

    // Centrar mapa en los puntos si hay datos (protegido contra transiciones del contenedor)
    if (enriched.length > 0 && mode !== 'pick') {
      try {
        map.invalidateSize({ animate: false })
        const selectedObj = enriched.find((g) => g.codProveedor === selectedProveedor)
        if (selectedObj) {
          map.setView([Number(selectedObj.latitud), Number(selectedObj.longitud)], 12, { animate: false })
        } else {
          const bounds = L.latLngBounds(
            enriched.map((g) => [Number(g.latitud), Number(g.longitud)] as [number, number]),
          )
          if (userPos) bounds.extend(userPos)
          map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12, animate: false })
        }
      } catch {
        // Ignorar carrera transitoria mientras el acordeón se anima
      }
    }
  }, [enriched, selectedProveedor, userPos, mode, pickedCoords, masCercano, onSelectGrifo, sizeTick])

  const locateMe = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS no disponible; usando referencia Piura Centro.')
      setUserPos(PIURA_CENTER)
      return
    }
    setLocating(true)
    setGpsStatus(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos([pos.coords.latitude, pos.coords.longitude])
        setGpsStatus('Ubicación GPS activa')
        setLocating(false)
      },
      () => {
        setUserPos(PIURA_CENTER)
        setGpsStatus('Permiso GPS denegado · Usando referencia Piura Centro')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 7000 },
    )
  }

  return (
    <div className="space-y-3">
      {mode === 'select' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={locateMe} loading={locating}>
              <LocateFixed className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
              Ubicarme (GPS)
            </Button>

            {masCercano && onSelectGrifo && (
              <button
                type="button"
                onClick={() => onSelectGrifo(masCercano)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-orange-500/30 bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-500/15 dark:text-orange-300"
              >
                <Navigation className="h-3.5 w-3.5" />
                Más cercano: {shortGrifoName(masCercano.razonSocial)} ({masCercano.distKm.toFixed(1)} km)
              </button>
            )}

            {mejorTarifa && onSelectGrifo && (
              <button
                type="button"
                onClick={() => onSelectGrifo(mejorTarifa)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-teal-500/30 bg-teal-500/10 px-3 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-500/15 dark:text-teal-300"
              >
                <Tag className="h-3.5 w-3.5" />
                Mejor tarifa: S/ {mejorTarifa.minPrecio?.toFixed(2)}
              </button>
            )}
          </div>

          {gpsStatus && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Sparkles className="h-3 w-3 text-orange-500" />
              {gpsStatus}
            </span>
          )}
        </div>
      )}

      {mode === 'pick' && (
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <MapPin className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          <span>
            Haz clic en cualquier punto del mapa para fijar las coordenadas GPS del nuevo grifo.
          </span>
        </div>
      )}

      <div className="relative isolate z-0 overflow-hidden rounded-2xl border border-slate-200/85 shadow-inner dark:border-white/10">
        <div
          ref={containerRef}
          className={cn('w-full', heightClass)}
        />
      </div>

      {mode === 'select' && enriched.length > 0 && (
        <div className="max-h-[148px] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {enriched.map((g) => {
              const active = g.codProveedor === selectedProveedor
              return (
                <button
                  key={g.codProveedor}
                  type="button"
                  onClick={() => onSelectGrifo?.(g)}
                  className={cn(
                    'flex cursor-pointer flex-col rounded-xl border p-2.5 text-left text-xs transition',
                    active
                      ? 'border-teal-500 bg-teal-500/10 ring-1 ring-teal-500/30'
                      : 'border-slate-200/80 bg-white/75 hover:border-orange-400/60 dark:border-white/10 dark:bg-[#1C202B]/70',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-bold text-slate-900 dark:text-white">
                      {shortGrifoName(g.razonSocial)}
                    </span>
                    <span className="shrink-0 rounded-full bg-orange-500/12 px-2 py-0.5 text-[10px] font-bold tabular-nums text-orange-700 dark:text-orange-300">
                      {g.distKm.toFixed(1)} km
                    </span>
                  </div>
                  <span className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {g.direccion || 'Piura'} · {g.codContrato}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
