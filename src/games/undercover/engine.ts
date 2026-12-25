import type {
  ActionCtx,
  BaseView,
  CommonAction,
  Ctx,
  GameEngine,
  PlayerId,
  Scores,
} from '@/core/engine'
import { shuffle } from '@/core/random'
import { clean, sameAnswer } from '@/core/text'
import { addScores, carryScores, leaders, tally, type Votes } from '@/core/vote'
import themes from '@/data/undercover.json'

export type Role = 'civil' | 'undercover' | 'white'

export interface UndercoverConfig {
  undercovers: number
  whites: number
  /** Mr. White n'ouvre jamais un tour de parole. */
  whiteNeverFirst: boolean
  /** En 1 téléphone : vote secret en se passant l'appareil, ou à main levée. */
  secretVote: boolean
  /** Durée du débat avant le vote, 0 pour ne pas limiter. */
  debate: number
  /** Thèmes retenus. Vide : tous. */
  themes: string[]
}

export type Winner = 'civils' | 'undercover' | 'white' | 'intrus'

interface Seat {
  id: PlayerId
  role: Role
  word: string | null
  seen: boolean
  alive: boolean
}

interface Verdict {
  /** `null` : égalité, personne n'est éliminé. */
  out: PlayerId | null
  counts: Record<PlayerId, number>
}

interface Guess {
  text: string
  correct: boolean
}

export interface UndercoverState {
  phase: 'mots' | 'indices' | 'debat' | 'vote' | 'verdict' | 'chance' | 'fin'
  round: number
  /** Tour de table, à partir de 1. */
  turn: number
  config: UndercoverConfig
  seats: Seat[]
  words: { civil: string; undercover: string }
  order: PlayerId[]
  speaker: number
  votes: Votes
  /** Second tour de vote entre ex æquo. */
  runoff: PlayerId[] | null
  verdict: Verdict | null
  guess: Guess | null
  winner: Winner | null
  gained: Scores
  scores: Scores
  endsAt: number | null
}

export type UndercoverAction =
  | { type: 'vu' }
  | { type: 'suivant' }
  | { type: 'passer-au-vote' }
  | { type: 'vote'; target: PlayerId }
  /** Vote à main levée : la tablée désigne directement l'éliminé. */
  | { type: 'eliminer'; target: PlayerId | null }
  | { type: 'continuer' }
  | { type: 'deviner'; text: string }
  /** Accepte une réponse de Mr. White refusée à cause de l'orthographe. */
  | { type: 'accepter' }

export interface UndercoverView extends BaseView {
  phase: UndercoverState['phase']
  round: number
  turn: number
  mine: { white: boolean; word: string | null; seen: boolean; alive: boolean } | null
  seats: { id: PlayerId; alive: boolean; role: Role | null; word: string | null }[]
  counts: { undercovers: number; whites: number }
  order: PlayerId[]
  speaker: number
  myVote: PlayerId | null
  runoff: PlayerId[] | null
  secretVote: boolean
  verdict: Verdict | null
  guess: Guess | null
  winner: Winner | null
  words: { civil: string; undercover: string } | null
  gained: Scores
  /** Durée du débat, en secondes. */
  debate: number
  endsAt: number | null
}

type S = UndercoverState

const POINTS = { civil: 2, undercover: 10, white: 6 } as const

interface Pair {
  civil: string
  undercover: string
}

export const THEMES = themes.map(({ id, nom, paires }) => ({ id, nom, count: paires.length }))

function pairs(selected: readonly string[]): [string, string][] {
  const kept = themes.filter((theme) => selected.length === 0 || selected.includes(theme.id))
  return (kept.length > 0 ? kept : themes).flatMap((theme) => theme.paires as [string, string][])
}

/** Nombre d'intrus maximal : les civils doivent rester majoritaires. */
export function maxIntruders(players: number): number {
  return Math.max(1, Math.floor((players - 1) / 2))
}

/** Répartition conseillée selon le nombre de joueurs. */
export function suggestedRoles(players: number): { undercovers: number; whites: number } {
  if (players <= 4) return { undercovers: 1, whites: 0 }
  if (players <= 6) return { undercovers: 1, whites: 1 }
  if (players <= 8) return { undercovers: 2, whites: 1 }
  if (players <= 10) return { undercovers: 3, whites: 1 }
  if (players <= 12) return { undercovers: 3, whites: 2 }
  if (players <= 14) return { undercovers: 4, whites: 2 }
  return { undercovers: 5, whites: 2 }
}

const alive = (state: S) => state.seats.filter((seat) => seat.alive)
const seatOf = (state: S, id: PlayerId | null) => state.seats.find((seat) => seat.id === id)

function speakingOrder(state: S, ctx: Ctx): PlayerId[] {
  const order = shuffle(ctx.rng, alive(state))
  if (state.config.whiteNeverFirst && order[0]?.role === 'white') {
    const other = order.findIndex((seat) => seat.role !== 'white')
    if (other > 0) [order[0], order[other]] = [order[other]!, order[0]!]
  }
  return order.map((seat) => seat.id)
}

function startTurn(state: S, ctx: Ctx, turn: number): S {
  return {
    ...state,
    phase: 'indices',
    turn,
    order: speakingOrder(state, ctx),
    speaker: 0,
    votes: {},
    runoff: null,
    verdict: null,
    guess: null,
    endsAt: null,
  }
}

function startDebate(state: S, ctx: Ctx): S {
  if (state.config.debate === 0) return startVote(state)
  return { ...state, phase: 'debat', endsAt: ctx.now + state.config.debate * 1000 }
}

function startVote(state: S, runoff: PlayerId[] | null = null): S {
  return { ...state, phase: 'vote', votes: {}, runoff, endsAt: null }
}

function voters(state: S): PlayerId[] {
  return alive(state).map((seat) => seat.id)
}

function closeVote(state: S): S {
  const counts = tally(state.votes)
  const top = leaders(counts)
  if (top.length === 1) return eliminate(state, top[0]!, counts)
  // Première égalité : on revote entre ex æquo. Deuxième : personne ne sort.
  if (top.length > 1 && !state.runoff) return startVote(state, top)
  return { ...state, phase: 'verdict', verdict: { out: null, counts } }
}

function eliminate(state: S, id: PlayerId | null, counts: Record<PlayerId, number> = {}): S {
  return {
    ...state,
    phase: 'verdict',
    verdict: { out: id, counts },
    seats: state.seats.map((seat) => (seat.id === id ? { ...seat, alive: false } : seat)),
  }
}

/** Camp vainqueur, ou `null` si la partie continue. */
export function winnerOf(seats: readonly Pick<Seat, 'role' | 'alive'>[]): Winner | null {
  const left = (role: Role) => seats.filter((seat) => seat.alive && seat.role === role).length
  const undercovers = left('undercover')
  const whites = left('white')
  if (undercovers + whites === 0) return 'civils'
  if (left('civil') > 1) return null
  if (undercovers === 0) return 'white'
  return whites === 0 ? 'undercover' : 'intrus'
}

function finish(state: S, winner: Winner): S {
  const gained: Scores = {}
  for (const { id, role, alive: standing } of state.seats) {
    if (winner === 'civils' && role === 'civil') gained[id] = POINTS.civil
    if ((winner === 'undercover' || winner === 'intrus') && role === 'undercover') {
      gained[id] = POINTS.undercover
    }
    if (winner === 'intrus' && role === 'white' && standing) gained[id] = POINTS.white
    if (winner === 'white' && role === 'white' && (standing || id === state.verdict?.out)) {
      gained[id] = POINTS.white
    }
  }
  return {
    ...state,
    phase: 'fin',
    winner,
    gained,
    scores: addScores(state.scores, gained),
    endsAt: null,
  }
}

function afterVerdict(state: S, ctx: Ctx): S {
  const winner = winnerOf(state.seats)
  return winner ? finish(state, winner) : startTurn(state, ctx, state.turn + 1)
}

function reduce(state: S, action: UndercoverAction | CommonAction, ctx: ActionCtx): S {
  const me = seatOf(state, ctx.by)

  switch (state.phase) {
    case 'mots': {
      if (action.type === 'vu' && me && !me.seen) {
        const seats = state.seats.map((seat) => (seat === me ? { ...seat, seen: true } : seat))
        const next = { ...state, seats }
        return seats.every((seat) => seat.seen) ? startTurn(next, ctx, 1) : next
      }
      if (action.type === 'force' && ctx.host) return startTurn(state, ctx, 1)
      return state
    }

    case 'indices': {
      const speaking = state.order[state.speaker]
      if (action.type === 'suivant' && (ctx.host || ctx.by === speaking)) {
        const speaker = state.speaker + 1
        return speaker < state.order.length ? { ...state, speaker } : startDebate(state, ctx)
      }
      if (action.type === 'force' && ctx.host) {
        const speaker = state.speaker + 1
        return speaker < state.order.length ? { ...state, speaker } : startDebate(state, ctx)
      }
      if (action.type === 'passer-au-vote' && ctx.host) return startVote(state)
      return state
    }

    case 'debat':
      return action.type === 'passer-au-vote' && ctx.host ? startVote(state) : state

    case 'vote': {
      if (action.type === 'vote' && me?.alive && action.target !== me.id) {
        const target = seatOf(state, action.target)
        if (!target?.alive) return state
        if (state.runoff && !state.runoff.includes(target.id)) return state
        const next = { ...state, votes: { ...state.votes, [me.id]: target.id } }
        return voters(state).every((id) => next.votes[id]) ? closeVote(next) : next
      }
      if (action.type === 'eliminer' && ctx.host && ctx.mode === 'local') {
        if (action.target !== null && !seatOf(state, action.target)?.alive) return state
        return eliminate(state, action.target)
      }
      if (action.type === 'force' && ctx.host) return closeVote(state)
      return state
    }

    case 'verdict': {
      if (action.type !== 'continuer' || !ctx.host) return state
      const out = seatOf(state, state.verdict?.out ?? null)
      return out?.role === 'white' ? { ...state, phase: 'chance' } : afterVerdict(state, ctx)
    }

    case 'chance': {
      const allowed = ctx.host || ctx.by === state.verdict?.out
      if (action.type === 'deviner' && allowed && !state.guess) {
        const text = clean(action.text, 40)
        if (!text) return state
        return { ...state, guess: { text, correct: sameAnswer(text, state.words.civil) } }
      }
      if (action.type === 'accepter' && ctx.host && state.guess && !state.guess.correct) {
        return { ...state, guess: { ...state.guess, correct: true } }
      }
      if (action.type === 'continuer' && ctx.host && state.guess) {
        return state.guess.correct ? finish(state, 'white') : afterVerdict(state, ctx)
      }
      if (action.type === 'force' && ctx.host && !state.guess) return afterVerdict(state, ctx)
      return state
    }

    case 'fin':
      return state
  }
}

function waiting(state: S): PlayerId[] {
  switch (state.phase) {
    case 'mots':
      return state.seats.filter((seat) => !seat.seen).map((seat) => seat.id)
    case 'indices':
      return state.order.slice(state.speaker, state.speaker + 1)
    case 'vote':
      return voters(state).filter((id) => !state.votes[id])
    case 'chance':
      return state.guess || !state.verdict?.out ? [] : [state.verdict.out]
    default:
      return []
  }
}

export const engine: GameEngine<S, UndercoverAction, UndercoverView, UndercoverConfig> = {
  create(players, config, ctx, carry) {
    const [pair] = ctx.draw('undercover', pairs(config.themes), 1, (item) => item.join('/'))
    if (!pair) throw new Error('Aucune paire de mots')
    const [civil, undercover] = shuffle(ctx.rng, pair) as [string, string]
    const words: Pair = { civil, undercover }
    const deal = shuffle<Role>(
      ctx.rng,
      players.map((_, i) => {
        if (i < config.undercovers) return 'undercover'
        return i < config.undercovers + config.whites ? 'white' : 'civil'
      }),
    )
    return {
      phase: 'mots',
      round: carry.round,
      turn: 0,
      config,
      seats: players.map(({ id }, i) => {
        const role = deal[i]!
        return {
          id,
          role,
          word: role === 'white' ? null : words[role],
          seen: false,
          alive: true,
        }
      }),
      words,
      order: [],
      speaker: 0,
      votes: {},
      runoff: null,
      verdict: null,
      guess: null,
      winner: null,
      gained: {},
      scores: carryScores(
        players.map((player) => player.id),
        carry.scores,
      ),
      endsAt: null,
    }
  },

  reduce,

  tick(state, ctx) {
    if (state.phase === 'debat' && state.endsAt !== null && ctx.now >= state.endsAt) {
      return startVote(state)
    }
    return state
  },

  view(state, viewer) {
    const me = seatOf(state, viewer)
    const over = state.phase === 'fin'
    const { undercovers, whites } = state.config
    return {
      phase: state.phase,
      waiting: waiting(state),
      scores: state.scores,
      round: state.round,
      turn: state.turn,
      mine: me
        ? { white: me.role === 'white', word: me.word, seen: me.seen, alive: me.alive }
        : null,
      seats: state.seats.map(({ id, alive: standing, role, word }) => ({
        id,
        alive: standing,
        role: over || !standing ? role : null,
        word: over ? word : null,
      })),
      counts: { undercovers, whites },
      order: state.order,
      speaker: state.speaker,
      myVote: viewer ? (state.votes[viewer] ?? null) : null,
      runoff: state.runoff,
      secretVote: state.config.secretVote,
      verdict: state.verdict,
      guess: state.guess,
      winner: state.winner,
      words: over ? state.words : null,
      gained: state.gained,
      debate: state.config.debate,
      endsAt: state.endsAt,
    }
  },

  handoff(state) {
    const to = waiting(state)[0]
    if (!to) return null
    if (state.phase === 'mots') return { to, key: `mots:${to}`, why: 'Découvre ton mot secret' }
    if (state.phase === 'vote' && state.config.secretVote) {
      const lap = `${state.turn}${state.runoff ? 'bis' : ''}`
      return { to, key: `vote:${lap}:${to}`, why: 'Vote en secret' }
    }
    return null
  },
}
