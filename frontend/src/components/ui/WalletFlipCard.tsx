import { useState } from 'react'
import { motion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { Fuel, PenTool, QrCode, RotateCw, ShieldCheck } from 'lucide-react'
import { moneda, numero } from '@/lib/formatters'

interface WalletFlipCardProps {
  codigoVale?: string | null
  proveedorNombre: string
  contrato: string
  combustible: string
  choferNombre: string
  galones: string | number
  precio: string | number
  estimado: number
  tieneFirma?: boolean
}

export function WalletFlipCard({
  codigoVale,
  proveedorNombre,
  contrato,
  combustible,
  choferNombre,
  galones,
  precio,
  estimado,
  tieneFirma = false,
}: WalletFlipCardProps) {
  const [flipped, setFlipped] = useState(false)
  const displayCode = codigoVale || 'AAAAMMNNNN'
  const qrValue = codigoVale
    ? `${window.location.origin}/verificar/${encodeURIComponent(codigoVale)}`
    : `${window.location.origin}/login`

  return (
    <div className="space-y-3" style={{ perspective: 1200 }}>
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative min-h-[296px] w-full"
      >
        {/* CARA FRONTAL (Energy Wallet Pass) */}
        <div
          style={{ backfaceVisibility: 'hidden' }}
          className="energy-surface absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[24px] p-6 text-white shadow-2xl ring-1 ring-white/10"
        >
          <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-orange-500/30 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-12 h-40 w-40 rounded-full bg-amber-400/15 blur-2xl" />

          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-orange-300/90">
                Logística360 · Energy Pass
              </span>
              <div className="mt-1 font-mono text-xl font-extrabold tracking-tight tabular-nums">
                {displayCode}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {tieneFirma && (
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-2 py-0.5 text-[10px] font-semibold text-teal-200 ring-1 ring-teal-400/30">
                  <PenTool className="h-2.5 w-2.5" />
                  Firmado
                </span>
              )}
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-500/20 text-orange-300 ring-1 ring-orange-400/30">
                <Fuel className="h-5 w-5" />
              </div>
            </div>
          </div>

          <div className="relative z-10 space-y-2 border-t border-white/15 pt-3.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Grifo</span>
              <span className="truncate font-semibold">{proveedorNombre}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Contrato</span>
              <span className="font-semibold">{contrato}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Combustible</span>
              <span className="truncate font-semibold">{combustible}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Chofer emisor</span>
              <span className="truncate font-semibold">{choferNombre}</span>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/30 p-3 text-center backdrop-blur-sm">
            <div>
              <div className="text-[10px] text-slate-400">Galones</div>
              <div className="mt-0.5 text-sm font-bold tabular-nums">
                {galones ? numero(galones) : '0.00'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Precio / gal</div>
              <div className="mt-0.5 text-sm font-bold tabular-nums">
                {precio ? moneda(precio) : 'S/ 0.00'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Estimado</div>
              <div className="mt-0.5 text-sm font-bold tabular-nums text-orange-300">
                {moneda(estimado)}
              </div>
            </div>
          </div>
        </div>

        {/* CARA POSTERIOR (QR Verificable 3D) */}
        <div
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          className="energy-surface absolute inset-0 flex flex-col items-center justify-center rounded-[24px] p-6 text-center text-white shadow-2xl ring-1 ring-white/10"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-200 ring-1 ring-teal-400/30">
            <ShieldCheck className="h-3.5 w-3.5" />
            {codigoVale ? 'QR Oficial Verificable' : 'Vista Previa QR'}
          </span>

          <div className="mt-3 rounded-2xl bg-white p-3 shadow-lg">
            <QRCodeSVG value={qrValue} size={136} level="M" fgColor="#14171F" bgColor="#FFFFFF" />
          </div>

          <div className="mt-3 font-mono text-sm font-extrabold tracking-wider text-orange-300">
            #{displayCode}
          </div>
          <p className="mt-1 max-w-xs text-[11px] text-slate-300">
            {codigoVale
              ? 'Escanea con el celular del operador en grifo o verifica autenticidad pública.'
              : 'Al confirmar la emisión, este QR se activará con la huella SHA-256 del vale.'}
          </p>
        </div>
      </motion.div>

      <button
        type="button"
        onClick={() => setFlipped((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200/85 bg-white/85 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-orange-400/60 hover:text-orange-600 dark:border-white/10 dark:bg-[#1C202B] dark:text-slate-200 dark:hover:text-orange-400"
      >
        {flipped ? <RotateCw className="h-3.5 w-3.5" /> : <QrCode className="h-3.5 w-3.5 text-orange-500" />}
        {flipped ? 'Voltear al frente de la tarjeta' : 'Girar tarjeta 3D y ver QR'}
      </button>
    </div>
  )
}
