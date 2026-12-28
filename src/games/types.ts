import type { ComponentType } from 'react'
import type {
  BaseView,
  CommonAction,
  GameEngine,
  PlayMode,
  Player,
  PlayerId,
  Scores,
} from '@/core/engine'

export const GAME_IDS = [
  'undercover',
  'bombe',
  'faux-artiste',
  'times-up',
  'qui-pourrait',
  'telephone-dessine',
  'petit-bac',
  'loup-garou',
  'bataille-navale',
  'insight',
  'meme',
  'blanc-manger',
] as const

export type GameId = (typeof GAME_IDS)[number]

export function isGameId(value: unknown): value is GameId {
  return typeof value === 'string' && (GAME_IDS as readonly string[]).includes(value)
}

/** Messages éphémères : trait en cours, réactions. Jamais enregistrés dans l'état. */
export interface LiveChannel {
  send(data: unknown): void
  subscribe(listener: (data: unknown, from: PlayerId) => void): () => void
}

export interface ScreenProps<V, A> {
  view: V
  /** Joueur qui regarde l'écran. `null` : la tablée (1 téléphone) ou un spectateur. */
  me: PlayerId | null
  mode: PlayMode
  /** Partie en cours, pour ce que ce téléphone note de son côté. Change à chaque manche. */
  match: string
  /** Peut animer la partie : hôte du salon, ou téléphone unique. */
  host: boolean
  players: Player[]
  send(action: A | CommonAction): void
  /** Horloge de référence, corrigée du décalage avec l'hôte. */
  now(): number
  live: LiveChannel
  /** Relance une manche avec les mêmes réglages. */
  again(): void
  /** Retour au choix du jeu. */
  exit(): void
}

export interface SettingsProps<C> {
  config: C
  onChange(config: C): void
  players: Player[]
  mode: PlayMode
}

export interface GameModule<S extends { scores: Scores }, A, V extends BaseView, C> {
  engine: GameEngine<S, A, V, C>
  defaults(players: Player[], mode: PlayMode): C
  /** Réaligne les réglages quand la liste des joueurs change. */
  adapt?(config: C, players: Player[], mode: PlayMode): C
  /** Partie enregistrée par une ancienne version, que celle-ci ne sait plus afficher. */
  outdated?(state: S): boolean
  /** Raison qui empêche de lancer la partie, ou `null`. */
  problem?(config: C, players: Player[], mode: PlayMode): string | null
  Settings: ComponentType<SettingsProps<C>>
  Screen: ComponentType<ScreenProps<V, A>>
}

// Le registre manipule des modules dont il ignore les types internes.
// oxlint-disable-next-line typescript/no-explicit-any
export type AnyModule = GameModule<any, any, any, any>
