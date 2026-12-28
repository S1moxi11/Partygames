import type { BaseView, Player, PlayerId } from '@/core/engine'
import type { Profile } from '@/core/players'
import type { GameId } from '@/games/types'
import type { Json, Op } from './patch'

/** À incrémenter dès qu'un message change de forme, ou qu'un jeu change de contenu pour tous. */
export const PROTOCOL = 3

export const MAX_MEMBERS = 16

/** Sans I, L ni O, qui se confondent, ni W, trop long à dicter. */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVXYZ'
export const CODE_LENGTH = 4

export function randomCode(rng: () => number = Math.random): string {
  return Array.from(
    { length: CODE_LENGTH },
    () => CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)],
  ).join('')
}

/** Accepte un code tapé à la main comme un lien d'invitation complet. */
export function parseCode(text: string): string | null {
  const link = /rejoindre\/([a-z0-9]+)/i.exec(text)
  const code = (link?.[1] ?? text).toUpperCase().replace(/[^A-Z0-9]/g, '')
  return code.length === CODE_LENGTH ? code : null
}

/** Rythme du heartbeat, en millisecondes. */
export const BEAT = {
  /** Un invité envoie un ping à cet intervalle. */
  ping: 2_500,
  /** Sans nouvelles de l'hôte pendant ce délai, l'invité se reconnecte. */
  hostSilent: 7_500,
  /** Sans nouvelles d'un invité pendant ce délai, il est affiché absent. */
  guestSilent: 7_500,
  /** La partie n'attend plus un joueur absent depuis ce délai. */
  skipAbsent: 20_000,
} as const

export interface MemberView extends Player {
  online: boolean
}

export interface MatchView {
  game: GameId
  n: number
  players: Player[]
  view: BaseView
}

/** Tout ce qu'un joueur a le droit de voir du salon. */
export interface Snapshot {
  code: string
  you: PlayerId
  hostId: PlayerId
  members: MemberView[]
  selected: GameId | null
  match: MatchView | null
}

export type RejectReason = 'version' | 'complet' | 'exclu' | 'hote'

/**
 * Selfies : l'état du salon ne contient que des empreintes. Celui à qui il
 * manque une image la réclame, l'autre la lui envoie, une fois pour toutes.
 */
type PhotoMessage = { t: 'want'; marks: string[] } | { t: 'photo'; data: string }

/** Images déjà connues de ce téléphone. */
export interface Album {
  has(mark: string): boolean
  get(mark: string): string | undefined
  /** N'est appelée qu'avec une image vérifiée. */
  add(mark: string, data: string): void
}

export type GuestMessage =
  | { t: 'hello'; v: number; session: string; profile: Profile }
  | { t: 'ping'; at: number }
  | { t: 'action'; id: number; n: number; a: unknown }
  | { t: 'profile'; profile: Profile }
  | { t: 'live'; d: unknown }
  | { t: 'resync' }
  | { t: 'bye' }
  | PhotoMessage

export type HostMessage =
  | { t: 'welcome'; ack: number; now: number; state: Json }
  | { t: 'sync'; state: Json }
  | { t: 'patch'; ops: Op[] }
  | { t: 'pong'; at: number; now: number }
  | { t: 'ack'; id: number }
  | { t: 'live'; from: PlayerId; d: unknown }
  | { t: 'reject'; reason: RejectReason }
  /** La même session vient de s'ouvrir dans un autre onglet. */
  | { t: 'replaced' }
  | { t: 'closed' }
  | PhotoMessage

export function encode(message: GuestMessage | HostMessage): string {
  return JSON.stringify(message)
}

export function decode<T extends { t: string }>(data: unknown): T | null {
  if (typeof data !== 'string') return null
  try {
    const value: unknown = JSON.parse(data)
    if (typeof value === 'object' && value !== null && 't' in value) return value as T
  } catch {
    // Message illisible : on l'ignore.
  }
  return null
}
