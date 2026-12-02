import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, ExternalLink, QrCode, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/formatters'

interface ValeQrCardProps {
  codigoVale: string
  subtitle?: string
  compact?: boolean
  className?: string
}

export function ValeQrCard({
  codigoVale,
  subtitle = 'Presenta este QR en el grifo o escanéalo para verificar autenticidad',
  compact = false,
  className,
}: ValeQrCardProps) {
  const [copied, setCopied] = useState(false)
  const verifyUrl = `${window.location.origin}/verificar/${encodeURIComponent(codigoVale)}`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <div
      className={cn(
        'flex flex-col items-center gap-4 rounded-2xl border border-slate-200/80 bg-[#F8F7F4]/90 p-4 sm:flex-row dark:border-white/10 dark:bg-[#1C202B]/80',
        className,
      )}
    >
      <div className="shrink-0 rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-sm">
        <QRCodeSVG
          value={verifyUrl}
          size={compact ? 104 : 124}
          level="M"
          bgColor="#FFFFFF"
          fgColor="#14171F"
        />
      </div>

      <div className="min-w-0 flex-1 text-center sm:text-left">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
          <ShieldCheck className="h-3 w-3" />
          QR Verificable
        </div>
        <div className="mt-1.5 flex items-center justify-center gap-1.5 font-mono text-sm font-bold tabular-nums text-slate-900 sm:justify-start dark:text-white">
          <QrCode className="h-4 w-4 text-orange-500" />
          Vale #{codigoVale}
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>

        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
          <a
            href={verifyUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition hover:brightness-105"
          >
            <ExternalLink className="h-3 w-3" />
            Ver certificado público
          </a>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-orange-400/60 hover:text-orange-600 dark:border-white/10 dark:bg-[#14171F] dark:text-slate-200"
          >
            {copied ? <Check className="h-3 w-3 text-teal-500" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copiado' : 'Copiar enlace'}
          </button>
        </div>
      </div>
    </div>
  )
}
