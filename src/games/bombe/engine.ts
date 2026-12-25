import type {
  ActionCtx,
  BaseView,
  CommonAction,
  Ctx,
  GameEngine,
  PlayerId,
  Scores,
} from '@/core/engine'
import { between, pick, shuffle } from '@/core/random'
import { addScores, carryScores } from '@/core/vote'
import challenges from '@/data/bombe.json'
import dares from '@/data/gages.json'

export type Kind = keyof typeof challenges
export type Fuse = 'courte' | 'normale' | 'longue'

export const FUSES: Record<Fuse, { nom: string; min: number; max: number }> = {
  courte: { nom: 'Courte', min: 10, max: 25 },
  normale: { nom: 'Normale', min: 15, max: 45 },
  longue: { nom: 'Longue', min: 30, max: 75 },
}

export const KINDS: { id: Kind; nom: string; exemple: string }[] = [
  { id: 'categorie', nom: 'Catégories', exemple: 'Un fromage' },
  { id: 'contient', nom: 'Syllabes', exemple: 'Un mot qui contient TRA' },
  { id: 'debut', nom: 'Débuts de mot', exemple: 'Un mot qui commence par CHA' },
  { id: 'fin', nom: 'Fins de mot', exemple: 'Un mot finissant par -ON' },
]

export interface BombeConfig {
  fuse: Fuse
  lives: number
  kinds: Kind[]
  /** Le perdant de la manche tire un gage. */
  dares: boolean
}

export interface Challenge {
  kind: Kind
  /** Consigne courte, au-dessus. */
  label: string
  /** Ce qu'il faut trouver, en grand. */
  text: string
}

interface Seat {
  id: PlayerId
  lives: number
}

export interface BombeState {
  phase: 'pret' | 'tic' | 'boum' | 'fin'
  round: number
  config: BombeConfig
  seats: Seat[]
  holder: PlayerId
  challenge: Challenge
  /** Instants où la tension monte d'un cran. Le dernier est l'explosion. */
  marks: number[]
  level: number
  passes: number
  passedAt: number
  dare: string | null
  winner: PlayerId | null
  gained: Scores
  scores: Scores
}

export type BombeAction =
  | { type: 'allumer' }
  /** `from` évite qu'un double appui fasse sauter le tour du suivant. */
  | { type: 'passer'; from: PlayerId }
  | { type: 'changer' }
  | { type: 'continuer' }

export interface BombeView extends BaseView {
  phase: BombeState['phase']
  round: number
  seats: Seat[]
  maxLives: number
  holder: PlayerId
  next: PlayerId
  /** Masqué tant que la mèche n'est pas allumée. */
  challenge: Challenge | null
  /** Tension de 0 à 4. L'heure de l'explosion, elle, reste chez l'hôte. */
  level: number
  passes: number
  dare: string | null
  winner: PlayerId | null
  gained: Scores
}

type S = BombeState

const LABELS: Record<Kind, string> = {
  categorie: 'Trouve',
  contient: 'Un mot qui contient',
  debut: 'Un mot qui commence par',
  fin: 'Un mot finissant par',
}

const alive = (state: S) => state.seats.filter((seat) => seat.lives > 0)

/** Prochain joueur encore en vie, dans l'ordre de la table. */
function after(state: S, id: PlayerId): PlayerId {
  const start = state.seats.findIndex((seat) => seat.id === id)
  for (let step = 1; step <= state.seats.length; step++) {
    const seat = state.seats[(start + step) % state.seats.length]!
    if (seat.lives > 0) return seat.id
  }
  return id
}

function drawChallenge(config: BombeConfig, ctx: Ctx): Challenge {
  const kinds = config.kinds.length > 0 ? config.kinds : (['categorie'] as Kind[])
  // Les catégories, plus variées, sortent deux fois plus souvent.
  const kind = pick(ctx.rng, kinds.includes('categorie') ? [...kinds, 'categorie' as Kind] : kinds)
  const [text] = ctx.draw(`bombe-${kind}`, challenges[kind], 1, (item) => item)
  return { kind, label: LABELS[kind], text: text! }
}

function light(state: S, ctx: Ctx): S {
  const { min, max } = FUSES[state.config.fuse]
  const length = between(ctx.rng, min, max) * 1000
  // Les paliers bougent un peu à chaque fois : impossible de compter dans sa tête.
  const marks = [0.32, 0.56, 0.76, 0.9].map(
    (part) => ctx.now + length * (part + between(ctx.rng, -0.07, 0.07)),
  )
  return {
    ...state,
    phase: 'tic',
    marks: [...marks, ctx.now + length],
    level: 0,
    passes: 0,
    passedAt: ctx.now,
  }
}

function explode(state: S, ctx: Ctx): S {
  const seats = state.seats.map((seat) =>
    seat.id === state.holder ? { ...seat, lives: Math.max(0, seat.lives - 1) } : seat,
  )
  const dare = state.config.dares ? ctx.draw('gages', dares, 1, (item) => item)[0]! : null
  return { ...state, phase: 'boum', seats, dare, level: 4 }
}

function nextRound(state: S, ctx: Ctx): S {
  const left = alive(state)
  if (left.length <= 1) {
    const winner = left[0]?.id ?? null
    const gained: Scores = winner ? { [winner]: 1 } : {}
    return {
      ...state,
      phase: 'fin',
      winner,
      gained,
      scores: addScores(state.scores, gained),
      dare: null,
    }
  }
  // Le perdant rallume la mèche, ou son voisin s'il est éliminé.
  const stillIn = left.some((seat) => seat.id === state.holder)
  return {
    ...state,
    phase: 'pret',
    holder: stillIn ? state.holder : after(state, state.holder),
    challenge: drawChallenge(state.config, ctx),
    dare: null,
    level: 0,
    passes: 0,
  }
}

function pass(state: S, ctx: Ctx): S {
  return {
    ...state,
    holder: after(state, state.holder),
    passes: state.passes + 1,
    passedAt: ctx.now,
  }
}

function reduce(state: S, action: BombeAction | CommonAction, ctx: ActionCtx): S {
  const holding = ctx.by === state.holder

  switch (state.phase) {
    case 'pret':
      if ((action.type === 'allumer' && (holding || ctx.host)) || (action.type === 'force' && ctx.host)) {
        return light(state, ctx)
      }
      return state

    case 'tic':
      if (action.type === 'passer' && action.from === state.holder) {
        if (!holding && !(ctx.mode === 'local' && ctx.host)) return state
        // Un appui qui rebondit ne doit pas compter pour deux.
        return ctx.now - state.passedAt < 350 ? state : pass(state, ctx)
      }
      if (action.type === 'changer' && ctx.host) {
        return { ...state, challenge: drawChallenge(state.config, ctx) }
      }
      return action.type === 'force' && ctx.host ? pass(state, ctx) : state

    case 'boum':
      return action.type === 'continuer' && ctx.host ? nextRound(state, ctx) : state

    case 'fin':
      return state
  }
}

export const engine: GameEngine<S, BombeAction, BombeView, BombeConfig> = {
  create(players, config, ctx, carry) {
    const ids = players.map((player) => player.id)
    return {
      phase: 'pret',
      round: carry.round,
      config,
      seats: (ctx.mode === 'local' ? ids : shuffle(ctx.rng, ids)).map((id) => ({
        id,
        lives: config.lives,
      })),
      holder: pick(ctx.rng, ids),
      challenge: drawChallenge(config, ctx),
      marks: [],
      level: 0,
      passes: 0,
      passedAt: 0,
      dare: null,
      winner: null,
      gained: {},
      scores: carryScores(ids, carry.scores),
    }
  },

  reduce,

  tick(state, ctx) {
    if (state.phase !== 'tic') return state
    if (ctx.now >= state.marks.at(-1)!) return explode(state, ctx)
    const level = state.marks.filter((mark) => ctx.now >= mark).length
    return level === state.level ? state : { ...state, level }
  },

  view(state) {
    return {
      phase: state.phase,
      waiting: state.phase === 'pret' || state.phase === 'tic' ? [state.holder] : [],
      scores: state.scores,
      round: state.round,
      seats: state.seats,
      maxLives: state.config.lives,
      holder: state.holder,
      next: after(state, state.holder),
      challenge: state.phase === 'pret' ? null : state.challenge,
      level: state.level,
      passes: state.passes,
      dare: state.dare,
      winner: state.winner,
      gained: state.gained,
    }
  },
}
