import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Eraser, PenTool } from 'lucide-react'
import { cn } from '@/lib/formatters'

interface SignaturePadProps {
  value: string | null
  onChange: (dataUrl: string | null) => void
  label?: string
  className?: string
}

export function SignaturePad({
  value,
  onChange,
  label = 'Firma manuscrita digital (se estampa en el PDF oficial)',
  className,
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const [hasStroke, setHasStroke] = useState(Boolean(value))

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const width = 460
    const height = 132
    canvas.width = width * ratio
    canvas.height = height * ratio
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.scale(ratio, ratio)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 2.4
      ctx.strokeStyle = '#14171F'
    }
  }, [])

  useEffect(() => {
    if (!value) {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
      setHasStroke(false)
    }
  }, [value])

  const getPos = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * 460,
      y: ((e.clientY - rect.top) / rect.height) * 132,
    }
  }

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    canvas.setPointerCapture(e.pointerId)
    drawingRef.current = true
    const { x, y } = getPos(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const { x, y } = getPos(e)
    ctx.lineTo(x, y)
    ctx.stroke()
    if (!hasStroke) setHasStroke(true)
  }

  const finishStroke = () => {
    if (!drawingRef.current) return
    drawingRef.current = false
    const canvas = canvasRef.current
    if (canvas && hasStroke) {
      onChange(canvas.toDataURL('image/png'))
    }
  }

  const clear = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    setHasStroke(false)
    onChange(null)
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
          <PenTool className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
          {label}
        </span>
        {hasStroke && (
          <button
            type="button"
            onClick={clear}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
          >
            <Eraser className="h-3 w-3" />
            Limpiar firma
          </button>
        )}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-white dark:border-white/20">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerLeave={finishStroke}
          className="h-[132px] w-full touch-none cursor-crosshair"
        />
        {!hasStroke && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
            Traza tu firma aquí con el mouse o con el dedo en celular
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-6 bottom-4 border-b border-slate-200" />
      </div>
    </div>
  )
}
