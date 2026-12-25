/** Vibrations. Safari sur iPhone n'expose pas cette API : l'appel est alors sans effet. */

let enabled = true

const PATTERNS = {
  tap: 8,
  good: [12, 40, 20],
  skip: 24,
  bad: [70, 50, 70],
  turn: [35, 60, 35],
  reveal: [10, 30, 10, 30, 30],
  alarm: [90, 60, 90, 60, 90],
  boom: [450, 70, 220, 60, 120],
} as const satisfies Record<string, number | readonly number[]>

export function setHaptics(value: boolean): void {
  enabled = value
}

export function buzz(name: keyof typeof PATTERNS): void {
  if (!enabled || typeof navigator.vibrate !== 'function') return
  // Chrome refuse de vibrer, et le signale en erreur, avant le premier toucher.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return
  const pattern = PATTERNS[name]
  try {
    navigator.vibrate(typeof pattern === 'number' ? pattern : [...pattern])
  } catch {
    // Vibration refusée par le navigateur.
  }
}

export const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator
