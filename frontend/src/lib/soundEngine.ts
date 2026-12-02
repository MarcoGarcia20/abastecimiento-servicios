/**
 * Motor de sonidos sintéticos suaves estilo Apple (Web Audio API).
 * Sin archivos MP3 externos: instantáneo, agradable al oído y 100% compatible con CSP/PWA.
 */

const STORAGE_KEY = 'logistica360-sound-muted'

let audioCtx: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (isSoundMuted()) return null
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    if (!audioCtx) {
      audioCtx = new Ctx()
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {})
    }
    return audioCtx
  } catch {
    return null
  }
}

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, muted ? '1' : '0')
  } catch {
    // ignorar
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
) {
  const now = ctx.currentTime + startOffset
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freq, now)

  // Envolvente suave sin clics (attack corto + decay exponencial cristalino)
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(volume, now + 0.014)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + duration + 0.02)
}

/** Campanilla cálida dual estilo Apple Glass para mensaje nuevo recibido */
export function playMessageReceived(): void {
  const ctx = getContext()
  if (!ctx) return
  playTone(ctx, 659.25, 0, 0.22, 0.065, 'sine') // E5
  playTone(ctx, 1318.5, 0, 0.16, 0.018, 'triangle') // armónico suave
  playTone(ctx, 987.77, 0.095, 0.34, 0.072, 'sine') // B5
}

/** Pop sutil y táctil estilo iMessage al enviar un mensaje */
export function playMessageSent(): void {
  const ctx = getContext()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(460, now)
  osc.frequency.exponentialRampToValueAtTime(780, now + 0.065)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(0.055, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.1)
}

/** Acorde suave ascendente para operaciones exitosas (vale emitido, autorizado, etc.) */
export function playSuccess(): void {
  const ctx = getContext()
  if (!ctx) return
  playTone(ctx, 523.25, 0, 0.18, 0.05, 'sine') // C5
  playTone(ctx, 659.25, 0.075, 0.22, 0.055, 'sine') // E5
  playTone(ctx, 783.99, 0.15, 0.32, 0.06, 'sine') // G5
}

/** Tono sutil de atención para alertas o errores */
export function playAlert(): void {
  const ctx = getContext()
  if (!ctx) return
  playTone(ctx, 392.0, 0, 0.16, 0.05, 'triangle') // G4
  playTone(ctx, 329.63, 0.11, 0.24, 0.045, 'sine') // E4
}

/** Ping cristalino ultra-suave para sincronización en vivo de estados de vales */
export function playLiveSync(): void {
  const ctx = getContext()
  if (!ctx) return
  playTone(ctx, 880.0, 0, 0.2, 0.038, 'sine') // A5
  playTone(ctx, 1174.66, 0.07, 0.26, 0.032, 'sine') // D6
}
