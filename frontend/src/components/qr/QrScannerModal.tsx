import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Html5Qrcode } from 'html5-qrcode'
import { AlertTriangle, Camera, QrCode, ShieldAlert, X } from 'lucide-react'
import { Button } from '@/components/ui/Primitives'

interface QrScannerModalProps {
  open: boolean
  onClose: () => void
  onCodeDetected: (codigoVale: string) => void
}

function extractValeCode(raw: string): string {
  const clean = raw.trim()
  const match = clean.match(/(\d{10})/)
  if (match) return match[1]
  const parts = clean.split('/').filter(Boolean)
  return (parts[parts.length - 1] || clean).trim()
}

export function QrScannerModal({ open, onClose, onCodeDetected }: QrScannerModalProps) {
  const rawId = useId().replace(/:/g, '')
  const readerId = `qr-reader-${rawId}`
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const handledRef = useRef(false)

  const [cameraError, setCameraError] = useState<string | null>(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [manualInput, setManualInput] = useState('')

  useEffect(() => {
    if (!open) return
    handledRef.current = false
    setCameraError(null)
    setCameraReady(false)
    setManualInput('')

    let cancelled = false

    const startCamera = async () => {
      try {
        await new Promise((r) => window.setTimeout(r, 120))
        if (cancelled) return

        const el = document.getElementById(readerId)
        if (!el) return

        const qr = new Html5Qrcode(readerId)
        scannerRef.current = qr

        await qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 230, height: 230 } },
          (decodedText) => {
            if (handledRef.current) return
            handledRef.current = true
            const code = extractValeCode(decodedText)
            void stopScanner().finally(() => {
              onCodeDetected(code)
            })
          },
          () => {
            // Frame sin QR detectado: silencioso
          },
        )
        if (!cancelled) setCameraReady(true)
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? 'No se pudo acceder a la cámara (verifica permisos HTTPS o usa el lector manual inferior).'
              : 'Cámara no disponible en este dispositivo.',
          )
        }
      }
    }

    const stopScanner = async () => {
      const qr = scannerRef.current
      scannerRef.current = null
      if (qr) {
        try {
          if (qr.isScanning) {
            await qr.stop()
          }
          qr.clear()
        } catch {
          // Ignorar errores al liberar cámara
        }
      }
    }

    void startCamera()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      cancelled = true
      window.removeEventListener('keydown', onKey)
      void stopScanner()
    }
  }, [open, readerId, onClose, onCodeDetected])

  const submitManual = () => {
    const code = extractValeCode(manualInput)
    if (!code) return
    onCodeDetected(code)
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-md overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-[#14171F]/98"
          >
            {/* Header */}
            <div className="energy-surface flex items-center justify-between px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/20 text-orange-300 ring-1 ring-orange-400/30">
                  <Camera className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold">Escanear QR del Vale</h3>
                  <p className="text-[11px] text-slate-300">
                    Validación instantánea antifraude en grifo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                aria-label="Cerrar escáner"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="space-y-4 p-5">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-950 dark:border-white/10">
                <div id={readerId} className="min-h-[250px] w-full" />
                {!cameraReady && !cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/90 text-xs text-slate-300">
                    <QrCode className="h-8 w-8 animate-pulse text-orange-400" />
                    <span>Activando cámara del dispositivo...</span>
                  </div>
                )}
              </div>

              {cameraError && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{cameraError}</span>
                </div>
              )}

              {/* Respaldo rápido por código / enlace QR */}
              <div className="rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/90 p-3.5 dark:border-white/10 dark:bg-[#1C202B]/80">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <ShieldAlert className="h-3.5 w-3.5 text-orange-500" />
                  ¿Sin cámara o lector físico? Ingresa o pega el contenido del QR:
                </div>
                <div className="flex gap-2">
                  <input
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && submitManual()}
                    placeholder="Ej. 2026110025 o URL /verificar/..."
                    className="apple-input font-mono text-xs"
                  />
                  <Button size="sm" onClick={submitManual} disabled={!manualInput.trim()}>
                    Validar
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
