import type { ActionCtx, BaseView, CommonAction, Ctx, GameEngine, PlayerId } from '@/core/engine'
import { shuffle } from '@/core/random'
import cards from '@/data/times-up.json'

export interface Team {
  name: string
  color: string
  players: PlayerId[]
}

export interface TimesUpConfig {
  seconds: number
  cards: number
  themes: string[]
  teams: Team[]
}

export interface Card {
  text: string
  theme: string
}

/** Une carte passée en main pendant le tour. */
export interface Play {
  card: number
  found: boolean
}

export interface TimesUpState {
  phase: 'pret' | 'jeu' | 'recap' | 'manche' | 'fin'
  config: TimesUpConfig
  /** Manche de jeu : 0 libre, 1 un seul mot, 2 mime. */
  stage: number
  cards: Card[]
  /** Cartes restantes. La première est à deviner. */
  deck: number[]
  team: number
  /** Nombre de passages de chaque équipe, pour faire tourner l'orateur. */
  turns: number[]
  plays: Play[]
  /** points[équipe][manche] */
  points: number[][]
  endsAt: number | null
  /** Temps restant pendant une pause. */
  paused: number | null
  scores: Record<string, never>
}

export type TimesUpAction =
  | { type: 'demarrer' }
  | { type: 'trouve' }
  | { type: 'passer' }
  | { type: 'pause' }
  | { type: 'reprendre' }
  /** Corrige une carte du récapitulatif. */
  | { type: 'corriger'; index: number }
  | { type: 'valider' }
  | { type: 'manche-suivante' }

export interface TimesUpView extends BaseView {
  phase: TimesUpState['phase']
  stage: number
  seconds: number
  teams: (Team & { points: number[]; total: number; speaker: PlayerId | null })[]
  team: number
  card: Card | null
  left: number
  total: number
  plays: { text: string; found: boolean }[]
  found: number
  endsAt: number | null
  paused: number | null
  /** Équipes en tête à la fin de la partie. */
  winners: number[]
}

type S = TimesUpState

export const STAGES = [
  { nom: 'On parle', regle: 'Tout est permis, sauf dire le mot, le traduire ou l’épeler.' },
  { nom: 'Un seul mot', regle: 'Un mot par carte, pas un de plus. Une seule réponse par équipe.' },
  { nom: 'On mime', regle: 'Plus un mot. Des gestes, et des bruitages si besoin.' },
]

export const THEMES = cards.map(({ id, nom, cartes }) => ({ id, nom, count: cartes.length }))

/** Une carte passée puis retrouvée n'apparaît qu'une fois, avec son dernier sort. */
function record(plays: readonly Play[], card: number, found: boolean): Play[] {
  return [...plays.filter((item) => item.card !== card), { card, found }]
}

function play(state: S, found: boolean): S {
  const [card, ...rest] = state.deck
  if (card === undefined) return state
  const next: S = {
    ...state,
    plays: record(state.plays, card, found),
    deck: found ? rest : [...rest, card],
  }
  return next.deck.length === 0 ? stop(next) : next
}

/** Fin du chrono, ou plus aucune carte. */
function stop(state: S): S {
  return { ...state, phase: 'recap', endsAt: null, paused: null }
}

function confirm(state: S, ctx: Ctx): S {
  const played = new Set(state.plays.map((item) => item.card))
  const found = state.plays.filter((item) => item.found)
  const missed = state.plays.filter((item) => !item.found).map((item) => item.card)
  const untouched = state.deck.filter((card) => !played.has(card))
  const deck = shuffle(ctx.rng, [...untouched, ...missed])
  const points = state.points.map((row, team) =>
    team === state.team
      ? row.map((value, stage) => (stage === state.stage ? value + found.length : value))
      : row,
  )
  const turns = state.turns.map((value, team) => (team === state.team ? value + 1 : value))
  const next: S = {
    ...state,
    deck,
    points,
    turns,
    plays: [],
    team: (state.team + 1) % state.config.teams.length,
  }
  if (deck.length > 0) return { ...next, phase: 'pret' }
  return { ...next, phase: state.stage >= STAGES.length - 1 ? 'fin' : 'manche' }
}

function reduce(state: S, action: TimesUpAction | CommonAction, ctx: ActionCtx): S {
  if (!ctx.host) return state

  switch (state.phase) {
    case 'pret':
      return action.type === 'demarrer'
        ? {
            ...state,
            phase: 'jeu',
            plays: [],
            paused: null,
            endsAt: ctx.now + state.config.seconds * 1000,
          }
        : state

    case 'jeu':
      if (state.paused !== null) {
        return action.type === 'reprendre'
          ? { ...state, endsAt: ctx.now + state.paused, paused: null }
          : state
      }
      if (action.type === 'trouve') return play(state, true)
      if (action.type === 'passer') return play(state, false)
      if (action.type === 'pause' && state.endsAt !== null) {
        return { ...state, paused: Math.max(1_000, state.endsAt - ctx.now), endsAt: null }
      }
      return state

    case 'recap':
      if (action.type === 'corriger' && state.plays[action.index]) {
        return {
          ...state,
          plays: state.plays.map((item, i) =>
            i === action.index ? { ...item, found: !item.found } : item,
          ),
        }
      }
      return action.type === 'valider' ? confirm(state, ctx) : state

    case 'manche':
      return action.type === 'manche-suivante'
        ? {
            ...state,
            phase: 'pret',
            stage: state.stage + 1,
            deck: shuffle(
              ctx.rng,
              state.cards.map((_, i) => i),
            ),
          }
        : state

    case 'fin':
      return state
  }
}

const sum = (row: readonly number[]) => row.reduce((total, value) => total + value, 0)

export const engine: GameEngine<S, TimesUpAction, TimesUpView, TimesUpConfig> = {
  create(_players, config, ctx) {
    const chosen = cards.filter(
      (theme) => config.themes.length === 0 || config.themes.includes(theme.id),
    )
    const pool = (chosen.length > 0 ? chosen : cards).flatMap(({ nom, cartes }) =>
      cartes.map((text) => ({ text, theme: nom })),
    )
    const hand = ctx.draw('times-up', pool, config.cards, (card) => card.text)
    return {
      phase: 'pret',
      config,
      stage: 0,
      cards: hand,
      deck: shuffle(
        ctx.rng,
        hand.map((_, i) => i),
      ),
      team: Math.floor(ctx.rng() * config.teams.length),
      turns: config.teams.map(() => 0),
      plays: [],
      points: config.teams.map(() => STAGES.map(() => 0)),
      endsAt: null,
      paused: null,
      scores: {},
    }
  },

  reduce,

  tick(state, ctx) {
    if (state.phase !== 'jeu' || state.endsAt === null || ctx.now < state.endsAt) return state
    // La carte en cours reste affichée au récapitulatif : elle a pu être trouvée sur le gong.
    const [card] = state.deck
    const plays = card === undefined ? state.plays : record(state.plays, card, false)
    return stop({ ...state, plays })
  },

  view(state) {
    const { config } = state
    const totals = state.points.map(sum)
    const best = Math.max(...totals)
    return {
      phase: state.phase,
      waiting: [],
      scores: {},
      stage: state.stage,
      seconds: config.seconds,
      teams: config.teams.map((team, i) => ({
        ...team,
        points: state.points[i]!,
        total: totals[i]!,
        speaker: team.players[state.turns[i]! % Math.max(1, team.players.length)] ?? null,
      })),
      team: state.team,
      card: state.phase === 'jeu' ? (state.cards[state.deck[0]!] ?? null) : null,
      left: state.deck.length,
      total: state.cards.length,
      plays: state.plays.map(({ card, found }) => ({ text: state.cards[card]!.text, found })),
      found: state.plays.filter((item) => item.found).length,
      endsAt: state.endsAt,
      paused: state.paused,
      winners:
        state.phase === 'fin' ? totals.flatMap((total, i) => (total === best ? [i] : [])) : [],
    }
  },
}
