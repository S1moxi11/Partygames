import type { Player, PlayerId } from './engine'

export interface Profile {
  name: string
  avatar: string
  color: string
  /** Empreinte du selfie. `null` : avatar choisi à la place. Absente : pas encore pris. */
  photo?: string | null
}

/** Le selfie est pris, ou la personne a préféré un avatar. */
export function hasFace(profile: Pick<Profile, 'photo'>): boolean {
  return profile.photo !== undefined
}

/** Ne garde que ce que les jeux connaissent d'une personne. */
export function asPlayer({ id, name, avatar, color, photo }: Profile & { id: PlayerId }): Player {
  return { id, name, avatar, color, ...(photo && { photo }) }
}

export const NAME_MAX = 14

/**
 * Seize teintes distinctes sur fond sombre comme sur la feuille de dessin :
 * elles servent aussi d'encre dans Le Faux Artiste.
 */
export const COLORS = [
  '#ff5d9e',
  '#22c3e6',
  '#ffb520',
  '#8f6bff',
  '#35c96f',
  '#ff6b3d',
  '#3d8bff',
  '#e04dd8',
  '#8fc31f',
  '#e5383b',
  '#14b8a6',
  '#c08457',
  '#6574ff',
  '#d49a00',
  '#d6336c',
  '#7c8798',
  '#5f8f1f',
  '#ff9a8b',
] as const

export const AVATARS = [
  '🦊', '🐼', '🦄', '🐸', '🐙', '🦖', '🐯', '🐵',
  '🦉', '🐧', '🦁', '🐺', '🐨', '🦩', '🐝', '🦈',
  '👻', '🤖', '👽', '🎃', '🧙', '🧛', '🥷', '🤠',
  '🍕', '🌮', '🍩', '🥑', '🌶️', '🍄', '🌵', '🔥',
  '⚡', '🌙', '💎', '🎲', '🎸', '🪩', '🚀', '🛸',
] as const

/** Première teinte libre, sinon la moins utilisée. */
export function freeColor(taken: readonly string[], preferred?: string): string {
  if (preferred && !taken.includes(preferred)) return preferred
  const free = COLORS.find((color) => !taken.includes(color))
  if (free) return free
  const uses = (color: string) => taken.filter((item) => item === color).length
  return [...COLORS].sort((a, b) => uses(a) - uses(b))[0]!
}

export function freeAvatar(taken: readonly string[], random: number): string {
  const free = AVATARS.filter((avatar) => !taken.includes(avatar))
  const pool = free.length > 0 ? free : AVATARS
  return pool[Math.floor(random * pool.length)]!
}

/** « Max », « Max 2 », « Max 3 »… */
export function uniqueName(name: string, taken: readonly string[]): string {
  const used = new Set(taken.map((item) => item.toLowerCase()))
  if (!used.has(name.toLowerCase())) return name
  for (let i = 2; ; i++) {
    const candidate = `${name} ${i}`
    if (!used.has(candidate.toLowerCase())) return candidate
  }
}

const UNKNOWN: Player = { id: '', name: 'Inconnu', avatar: '❔', color: '#7c8798' }

export function findPlayer(players: readonly Player[], id: string | null | undefined): Player {
  return players.find((player) => player.id === id) ?? UNKNOWN
}

/** « Léa », « Léa et Max », « Léa, Max et Zoé ». */
export function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`
}
