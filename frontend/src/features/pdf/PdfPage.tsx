import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ExternalLink, Eye, FileDown, FileText, Search } from 'lucide-react'
import { useVales } from '@/hooks/useVales'
import { valesService } from '@/services/valesService'
import { useToast } from '@/app/ToastContext'
import {
  Button,
  EstadoBadge,
  GlassCard,
  PanelHeader,
  ResultBanner,
} from '@/components/ui/Primitives'
import { cn } from '@/lib/formatters'

export function PdfPage() {
  const { notify } = useToast()
  const { data: vales = [] } = useVales()

  const [codigoInput, setCodigoInput] = useState('')
  const [filtro, setFiltro] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewCodigo, setPreviewCodigo] = useState<string | null>(null)
  const [loadingPdf, setLoadingPdf] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const listaFiltrada = useMemo(() => {
    const q = filtro.trim().toLowerCase()
    return [...vales]
      .reverse()
      .filter(
        (v) =>
          !q ||
          v.codigoVale.toLowerCase().includes(q) ||
          (v.ticket ?? '').toLowerCase().includes(q) ||
          v.codProveedor.includes(q),
      )
  }, [vales, filtro])

  const cargarPdf = async (codigo: string, descargar = false) => {
    const clean = codigo.trim()
    if (!clean) return
    setLoadingPdf(true)
    setErrorMsg(null)
    try {
      const blob = await valesService.descargarPdfBlob(clean)
      const nextUrl = URL.createObjectURL(blob)
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return nextUrl
      })
      setPreviewCodigo(clean)

      if (descargar) {
        const a = document.createElement('a')
        a.href = nextUrl
        a.download = `Vale_Combustible_${clean}.pdf`
        document.body.appendChild(a)
        a.click()
        a.remove()
        notify(`PDF Vale_Combustible_${clean}.pdf descargado`, 'success')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo generar el PDF'
      setErrorMsg(msg)
      notify(msg, 'error')
    } finally {
      setLoadingPdf(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    cargarPdf(codigoInput, false)
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Selector lateral */}
      <div className="space-y-6 lg:col-span-5">
        <GlassCard>
          <PanelHeader
            title="Comprobante oficial A4"
            subtitle="Previsualiza y descarga el comprobante oficial del vale en formato PDF"
          />

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Código del vale <span className="text-rose-500">*</span>
              </label>
              <input
                required
                maxLength={10}
                value={codigoInput}
                onChange={(e) => setCodigoInput(e.target.value)}
                placeholder="Ej. 2026110003"
                className="apple-input font-mono font-bold tabular-nums"
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button type="submit" loading={loadingPdf} disabled={!codigoInput.trim()}>
                <Eye className="h-4 w-4" />
                Previsualizar
              </Button>
              <Button
                variant="secondary"
                loading={loadingPdf}
                disabled={!codigoInput.trim()}
                onClick={() => cargarPdf(codigoInput, true)}
              >
                <FileDown className="h-4 w-4" />
                Descargar PDF
              </Button>
            </div>
          </form>

          {errorMsg && (
            <ResultBanner status="error" title="Error al generar PDF" message={errorMsg} />
          )}
        </GlassCard>

        <GlassCard>
          <PanelHeader
            title="Vales registrados"
            subtitle="Haz clic en uno para previsualizarlo al instante"
          />
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder="Buscar vale o ticket..."
              className="apple-input pl-9"
            />
          </div>

          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {listaFiltrada.map((v) => {
              const active = previewCodigo === v.codigoVale
              return (
                <button
                  key={v.codigoVale}
                  type="button"
                  onClick={() => {
                    setCodigoInput(v.codigoVale)
                    cargarPdf(v.codigoVale, false)
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition',
                    active
                      ? 'border-orange-500 bg-orange-500/10 dark:border-orange-400'
                      : 'border-slate-200/75 hover:bg-orange-500/[0.04] dark:border-white/10 dark:hover:bg-[#1C202B]',
                  )}
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {v.codigoVale}
                    </span>
                    <EstadoBadge estado={v.estadoVale} />
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-400">
                    {v.ticket || v.idSuministro}
                  </span>
                </button>
              )
            })}
          </div>
        </GlassCard>
      </div>

      {/* Visor PDF integrado */}
      <GlassCard className="flex min-h-[460px] flex-col lg:col-span-7 lg:min-h-[600px]">
        <PanelHeader
          title={previewCodigo ? `Vista previa · Vale ${previewCodigo}.pdf` : 'Visor PDF integrado'}
          subtitle="Incluye Chofer emisor, Jefe autorizador, Ticket autogenerado, consumo y factura"
          action={
            previewUrl && previewCodigo ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => window.open(previewUrl, '_blank', 'noopener,noreferrer')}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir PDF
                </Button>
                <Button size="sm" onClick={() => cargarPdf(previewCodigo, true)}>
                  <FileDown className="h-3.5 w-3.5" />
                  Guardar archivo
                </Button>
              </div>
            ) : undefined
          }
        />

        {previewUrl ? (
          <div className="flex flex-1 flex-col gap-3">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-orange-500/20 bg-orange-500/5 px-3 py-2 text-[11px] text-slate-600 sm:hidden dark:border-orange-400/20 dark:bg-orange-500/10 dark:text-slate-300">
              <span>En celular, usa «Abrir PDF» para verlo a pantalla completa.</span>
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-semibold text-orange-600 underline dark:text-orange-400"
              >
                Abrir
              </a>
            </div>
            <iframe
              title={`PDF Vale ${previewCodigo}`}
              src={previewUrl}
              className="min-h-[420px] w-full flex-1 rounded-2xl border border-slate-200/80 bg-white lg:min-h-[540px] dark:border-white/10"
            />
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/90 p-8 text-center sm:p-10 dark:border-white/10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/12 text-orange-600 dark:text-orange-400">
              <FileText className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
              Selecciona un vale para previsualizar el PDF
            </h3>
            <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
              Haz clic en cualquiera de los vales de la lista para generar su documento oficial en
              tiempo real.
            </p>
          </div>
        )}
      </GlassCard>
    </div>
  )
}
