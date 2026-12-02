import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { cn } from '@/lib/formatters'

interface AudioMessagePlayerProps {
  src: string
  duracion?: number | null
  isMine: boolean
}

const WAVE_BARS = [35, 65, 50, 88, 72, 42, 95, 60, 48, 82, 92, 55, 40, 78, 66, 52, 74, 44]

function formatTime(sec: number) {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function AudioMessagePlayer({ src, duracion, isMine }: AudioMessagePlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [total, setTotal] = useState(duracion ?? 0)

  useEffect(() => {
    const el = audioRef.current
    if (!el) return

    const onTime = () => {
      setElapsed(el.currentTime)
      const d = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duracion || 1
      setTotal(d)
      setProgress(Math.min(1, el.currentTime / d))
    }
    const onEnded = () => {
      setPlaying(false)
      setProgress(0)
      setElapsed(0)
    }
    const onLoaded = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setTotal(el.duration)
      }
    }

    el.addEventListener('timeupdate', onTime)
    el.addEventListener('ended', onEnded)
    el.addEventListener('loadedmetadata', onLoaded)
    return () => {
      el.removeEventListener('timeupdate', onTime)
      el.removeEventListener('ended', onEnded)
      el.removeEventListener('loadedmetadata', onLoaded)
    }
  }, [duracion])

  const togglePlay = () => {
    const el = audioRef.current
    if (!el) return
    if (playing) {
      el.pause()
      setPlaying(false)
    } else {
      void el.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    }
  }

  return (
    <div className="flex min-w-[205px] items-center gap-2.5 py-0.5">
      <audio ref={audioRef} src={src} preload="metadata" />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pausar nota de voz' : 'Reproducir nota de voz'}
        className={cn(
          'flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition active:scale-95',
          isMine
            ? 'bg-white/22 text-white hover:bg-white/30'
            : 'bg-orange-500 text-white shadow-sm hover:bg-orange-600',
        )}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>

      <div className="flex flex-1 flex-col gap-1">
        <div className="flex h-6 items-center gap-[3px]">
          {WAVE_BARS.map((heightPct, idx) => {
            const barProgress = (idx + 1) / WAVE_BARS.length
            const active = barProgress <= progress
            return (
              <span
                key={idx}
                style={{ height: `${heightPct}%` }}
                className={cn(
                  'w-[3px] flex-1 rounded-full transition-colors duration-150',
                  isMine
                    ? active
                      ? 'bg-white'
                      : 'bg-white/40'
                    : active
                      ? 'bg-orange-500'
                      : 'bg-slate-300 dark:bg-slate-600',
                )}
              />
            )
          })}
        </div>

        <div
          className={cn(
            'flex items-center justify-between text-[10px] font-semibold tabular-nums',
            isMine ? 'text-white/85' : 'text-slate-500 dark:text-slate-400',
          )}
        >
          <span>{playing ? formatTime(elapsed) : formatTime(total || duracion || 0)}</span>
          <span>Nota de voz</span>
        </div>
      </div>
    </div>
  )
}
