/**
 * Sons synthétisés avec la Web Audio API : aucun fichier à télécharger.
 * Le contexte audio n'est créé qu'au premier appui, comme l'exige iOS.
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noise: AudioBuffer | null = null
let muted = false

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } }

function ensure(): AudioContext | null {
  if (ctx) return ctx
  if (typeof AudioContext === 'undefined') return null
  try {
    // « ambient » : la musique de la soirée continue de jouer par-dessus.
    const { audioSession } = navigator as AudioSessionNavigator
    if (audioSession) audioSession.type = 'ambient'
    ctx = new AudioContext({ latencyHint: 'interactive' })
  } catch {
    return null
  }
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.ratio.value = 12
  master = ctx.createGain()
  master.gain.value = 0.9
  master.connect(limiter).connect(ctx.destination)

  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return ctx
}

/** À appeler dans un geste de l'utilisateur. */
export function unlockAudio(): void {
  const audio = ensure()
  if (audio && audio.state !== 'running') void audio.resume().catch(() => {})
}

export function setMuted(value: boolean): void {
  muted = value
}

interface Tone {
  freq: number
  /** Fréquence d'arrivée, pour un glissando. */
  to?: number
  at?: number
  length: number
  gain?: number
  type?: OscillatorType
}

function tone({ freq, to, at = 0, length, gain = 0.2, type = 'sine' }: Tone): void {
  if (!ctx || !master) return
  const start = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, start + length)
  amp.gain.setValueAtTime(0.0001, start)
  amp.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.012, length / 4))
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length)
  osc.connect(amp).connect(master)
  osc.start(start)
  osc.stop(start + length + 0.03)
}

interface Burst {
  at?: number
  length: number
  gain?: number
  from: number
  to: number
  type?: BiquadFilterType
  q?: number
}

function burst({ at = 0, length, gain = 0.3, from, to, type = 'lowpass', q = 0.8 }: Burst): void {
  if (!ctx || !master || !noise) return
  const start = ctx.currentTime + at
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const amp = ctx.createGain()
  source.buffer = noise
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, start)
  filter.frequency.exponentialRampToValueAtTime(to, start + length)
  amp.gain.setValueAtTime(gain, start)
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length)
  source.connect(filter).connect(amp).connect(master)
  source.start(start, Math.random())
  source.stop(start + length + 0.03)
}

const SOUNDS = {
  tap: () => tone({ freq: 900, to: 620, length: 0.05, gain: 0.1, type: 'triangle' }),
  flip: () => {
    burst({ length: 0.16, gain: 0.16, from: 900, to: 4200, type: 'bandpass' })
    tone({ freq: 520, to: 780, at: 0.05, length: 0.12, gain: 0.08 })
  },
  reveal: () => {
    burst({ length: 0.5, gain: 0.08, from: 400, to: 6000, type: 'bandpass' })
    for (const [i, freq] of [392, 494, 587, 784].entries()) {
      tone({ freq, at: 0.12 + i * 0.05, length: 0.5, gain: 0.09, type: 'triangle' })
    }
  },
  good: () => {
    tone({ freq: 659, length: 0.1, gain: 0.16, type: 'triangle' })
    tone({ freq: 988, at: 0.08, length: 0.18, gain: 0.18, type: 'triangle' })
  },
  skip: () => tone({ freq: 480, to: 300, length: 0.13, gain: 0.14, type: 'triangle' }),
  bad: () => {
    tone({ freq: 220, to: 130, length: 0.3, gain: 0.18, type: 'sawtooth' })
    tone({ freq: 165, to: 98, at: 0.05, length: 0.32, gain: 0.14, type: 'square' })
  },
  beep: () => tone({ freq: 660, length: 0.13, gain: 0.2, type: 'triangle' }),
  go: () => {
    tone({ freq: 1320, length: 0.4, gain: 0.2, type: 'triangle' })
    tone({ freq: 660, length: 0.4, gain: 0.12 })
  },
  alarm: () => {
    for (const at of [0, 0.17, 0.34]) {
      tone({ freq: 880, at, length: 0.12, gain: 0.14, type: 'square' })
    }
  },
  turn: () => {
    tone({ freq: 587, length: 0.12, gain: 0.16, type: 'triangle' })
    tone({ freq: 880, at: 0.1, length: 0.22, gain: 0.16, type: 'triangle' })
  },
  join: () => tone({ freq: 440, to: 880, length: 0.14, gain: 0.13, type: 'triangle' }),
  letter: () => tone({ freq: 700, length: 0.03, gain: 0.07, type: 'square' }),
  shutter: () => {
    burst({ length: 0.05, gain: 0.35, from: 6500, to: 2200, type: 'bandpass', q: 1.4 })
    burst({ at: 0.09, length: 0.07, gain: 0.28, from: 4200, to: 1300, type: 'bandpass', q: 1.4 })
  },
  win: () => {
    for (const [i, freq] of [523, 659, 784, 1047, 1319].entries()) {
      tone({ freq, at: i * 0.1, length: 0.42, gain: 0.15, type: 'triangle' })
      tone({ freq: freq * 2, at: i * 0.1, length: 0.25, gain: 0.04 })
    }
    burst({ at: 0.45, length: 0.9, gain: 0.05, from: 7000, to: 3000, type: 'highpass' })
  },
  howl: () => {
    tone({ freq: 230, to: 460, length: 0.7, gain: 0.1, type: 'triangle' })
    tone({ freq: 460, to: 300, at: 0.68, length: 1.1, gain: 0.1, type: 'triangle' })
  },
  splash: () => {
    burst({ length: 0.5, gain: 0.3, from: 1500, to: 240 })
    burst({ at: 0.06, length: 0.3, gain: 0.12, from: 3200, to: 900, type: 'bandpass', q: 1.2 })
    for (const [i, freq] of [420, 560, 760].entries()) {
      tone({ freq, to: freq * 1.5, at: 0.16 + i * 0.07, length: 0.07, gain: 0.06 })
    }
  },
  hit: () => {
    burst({ length: 0.7, gain: 0.6, from: 2100, to: 90 })
    tone({ freq: 160, to: 42, length: 0.5, gain: 0.5 })
  },
  thunder: () => {
    burst({ length: 0.09, gain: 0.5, from: 7000, to: 2500, type: 'highpass' })
    burst({ at: 0.07, length: 1.3, gain: 0.45, from: 700, to: 70 })
  },
  sonar: () => {
    tone({ freq: 1180, to: 1120, length: 0.9, gain: 0.13 })
    tone({ freq: 1180, to: 1120, at: 0.5, length: 0.7, gain: 0.04 })
  },
  boom: () => {
    burst({ length: 1.7, gain: 0.95, from: 2600, to: 60 })
    burst({ length: 0.22, gain: 0.6, from: 5200, to: 900, type: 'highpass' })
    tone({ freq: 130, to: 28, length: 1.3, gain: 0.85 })
    tone({ freq: 74, to: 24, at: 0.03, length: 1.6, gain: 0.6, type: 'triangle' })
  },
} as const

export type SoundName = keyof typeof SOUNDS

export function play(name: SoundName): void {
  if (muted) return
  const audio = ensure()
  if (!audio || audio.state !== 'running') return
  SOUNDS[name]()
}

/** Tic-tac de la bombe : plus aigu et plus sec quand la tension monte. */
export function playTick(level: number, tock: boolean): void {
  if (muted || !ctx || ctx.state !== 'running') return
  const base = (tock ? 1050 : 1500) * (1 + level * 0.12)
  tone({ freq: base, to: base * 0.6, length: 0.045, gain: 0.2 + level * 0.05, type: 'square' })
  burst({ length: 0.03, gain: 0.12 + level * 0.03, from: 5000, to: 2500, type: 'bandpass', q: 2 })
}
