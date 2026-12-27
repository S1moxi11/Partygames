import type {
  ActionCtx,
  BaseView,
  CommonAction,
  Ctx,
  GameEngine,
  PlayMode,
  PlayerId,
  Scores,
} from '@/core/engine'
import { pick } from '@/core/random'
import { answerKey, clean, startsWithLetter } from '@/core/text'
import { addScores, carryScores } from '@/core/vote'
import data from '@/data/petit-bac.json'

export const PACKS = data.packs
export const CATEGORIES = data.categories
export const CATEGORY_COUNT = { min: 3, max: 8 } as const
export const ANSWER_MAX = 40

/** Temps restant quand quelqu'un crie « stop ». */
const STOP_DELAY = 10_000
const GRACE = 1_500
/** Durée du tirage de la lettre à l'écran. */
export const SPIN = 3_400

export interface PetitBacConfig {
  categories: string[]
  seconds: number
  laps: number
  /** Ajoute K, Q, U, W, X, Y et Z au tirage. */
  hardLetters: boolean
  /** Le premier qui a tout rempli laisse dix secondes aux autres. */
  stop: boolean
  /** 1 téléphone : tout le monde écrit sur papier et l'appareil arbitre. */
  paper: boolean
}

type Verdicts = Record<PlayerId, boolean>

export interface PetitBacState {
  phase: 'lettre' | 'ecriture' | 'correction' | 'points' | 'fin'
  round: number
  config: PetitBacConfig
  ids: PlayerId[]
  lap: number
  letter: string
  used: string[]
  /** Fin du tirage de la lettre, puis fin de l'écriture. */
  endsAt: number | null
  stoppedBy: PlayerId | null
  answers: Record<PlayerId, string[]>
  done: PlayerId[]
  category: number
  /** votes[catégorie][auteur][votant] */
  votes: Record<PlayerId, Verdicts>[]
  /** Points attribués à la main, en mode papier. */
  marks: Record<PlayerId, number[]>
  gained: Scores
  scores: Scores
}

export type PetitBacAction =
  | { type: 'partir' }
  | { type: 'brouillon'; answers: string[] }
  | { type: 'rendre'; answers: string[] }
  | { type: 'finir' }
  | { type: 'juger'; player: PlayerId; ok: boolean }
  | { type: 'noter'; player: PlayerId; points: number }
  | { type: 'categorie'; delta: 1 | -1 }
  | { type: 'suite' }

export interface SheetLine {
  player: PlayerId
  answer: string
  valid: boolean
  points: number
  ups: number
  downs: number
  /** Pouces à réunir, parmi les autres joueurs, pour changer le verdict. */
  needed: number
  mine: boolean | null
}

export interface PetitBacView extends BaseView {
  phase: PetitBacState['phase']
  round: number
  lap: number
  laps: number
  letter: string
  categories: string[]
  endsAt: number | null
  /** Durée du chrono en cours, en secondes. */
  seconds: number
  stoppedBy: PlayerId | null
  paper: boolean
  canStop: boolean
  mine: { answers: string[]; done: boolean } | null
  doneCount: number
  category: number
  sheet: SheetLine[] | null
  gained: Scores
}

type S = PetitBacState

function drawLetter(config: PetitBacConfig, used: readonly string[], ctx: Ctx): string {
  const letters = Array.from(
    data.lettres.courantes + (config.hardLetters ? data.lettres.difficiles : ''),
  )
  const fresh = letters.filter((letter) => !used.includes(letter))
  return pick(ctx.rng, fresh.length > 0 ? fresh : letters)
}

function startLap(state: S, ctx: Ctx, lap: number): S {
  const letter = drawLetter(state.config, state.used, ctx)
  const count = state.config.categories.length
  return {
    ...state,
    phase: 'lettre',
    lap,
    letter,
    used: [...state.used, letter],
    endsAt: ctx.now + SPIN,
    stoppedBy: null,
    answers: Object.fromEntries(state.ids.map((id) => [id, Array<string>(count).fill('')])),
    done: [],
    category: 0,
    votes: Array.from({ length: count }, () => ({})),
    marks: Object.fromEntries(state.ids.map((id) => [id, Array<number>(count).fill(0)])),
    gained: {},
  }
}

/** Chacun son tour sur le même téléphone. */
const inTurn = (state: S, mode: PlayMode) => mode === 'local' && !state.config.paper

function startWriting(state: S, ctx: Ctx): S {
  return {
    ...state,
    phase: 'ecriture',
    // En se passant l'appareil, le chrono part quand le joueur l'a en main.
    endsAt: inTurn(state, ctx.mode) ? null : ctx.now + state.config.seconds * 1000,
  }
}

function startReview(state: S): S {
  return { ...state, phase: 'correction', category: 0, endsAt: null }
}

function sanitizeAnswers(state: S, answers: unknown): string[] {
  const list = Array.isArray(answers) ? answers : []
  return state.config.categories.map((_, i) => clean(list[i], ANSWER_MAX))
}

function submit(state: S, id: PlayerId, ctx: Ctx, answers?: string[]): S {
  const next: S = {
    ...state,
    answers: answers ? { ...state.answers, [id]: answers } : state.answers,
    done: [...state.done, id],
  }
  if (next.done.length === state.ids.length) return startReview(next)
  if (inTurn(state, ctx.mode)) return { ...next, endsAt: null }

  const full = next.answers[id]!.every(Boolean)
  const cut = ctx.now + STOP_DELAY
  if (state.config.stop && full && !state.stoppedBy && (state.endsAt ?? 0) > cut) {
    return { ...next, stoppedBy: id, endsAt: cut }
  }
  return next
}

/** En 1 téléphone, la tablée n'a qu'une voix, et elle fait foi. */
const TABLE = 'table'

/**
 * Jugement d'une réponse. La première lettre donne un verdict provisoire, que
 * seule la majorité des autres joueurs peut renverser : l'auteur ne compte pas,
 * et un absent n'est attendu que s'il a rendu sa copie.
 */
function judge(state: S, category: number, author: PlayerId) {
  const answer = state.answers[author]?.[category] ?? ''
  const { [TABLE]: table, ...verdicts } = state.votes[category]?.[author] ?? {}
  const jury = state.ids.filter(
    (id) => id !== author && (id in verdicts || state.done.includes(id)),
  )
  const ups = jury.filter((id) => verdicts[id] === true).length
  const downs = jury.filter((id) => verdicts[id] === false).length
  const needed = Math.floor(jury.length / 2) + 1
  const plausible = startsWithLetter(answer, state.letter)
  const accepted = table ?? (plausible ? downs < needed : ups >= needed)
  return { answer, ups, downs, needed, valid: answer !== '' && accepted }
}

/** Points d'une catégorie : 2 si la réponse est unique, 1 si elle est partagée. */
export function categoryPoints(state: S, category: number): Scores {
  if (state.config.paper) {
    return Object.fromEntries(state.ids.map((id) => [id, state.marks[id]?.[category] ?? 0]))
  }
  const keys = new Map<string, number>()
  const valid = state.ids.filter((id) => judge(state, category, id).valid)
  const keyOf = (id: PlayerId) => answerKey(state.answers[id]![category]!)
  for (const id of valid) keys.set(keyOf(id), (keys.get(keyOf(id)) ?? 0) + 1)
  return Object.fromEntries(
    state.ids.map((id) => [id, valid.includes(id) ? (keys.get(keyOf(id)) === 1 ? 2 : 1) : 0]),
  )
}

function closeReview(state: S): S {
  const gained = state.config.categories.reduce<Scores>(
    (total, _, category) => addScores(total, categoryPoints(state, category)),
    {},
  )
  return { ...state, phase: 'points', gained, scores: addScores(state.scores, gained) }
}

function reduce(state: S, action: PetitBacAction | CommonAction, ctx: ActionCtx): S {
  const { by } = ctx
  const player = by !== null && state.ids.includes(by) ? by : null

  switch (state.phase) {
    case 'lettre':
      return (action.type === 'partir' || action.type === 'force') && ctx.host
        ? startWriting(state, ctx)
        : state

    case 'ecriture': {
      if (action.type === 'taken' && inTurn(state, ctx.mode) && state.endsAt === null) {
        return { ...state, endsAt: ctx.now + state.config.seconds * 1000 }
      }
      if (action.type === 'brouillon' && player && !state.done.includes(player)) {
        const answers = sanitizeAnswers(state, action.answers)
        return { ...state, answers: { ...state.answers, [player]: answers } }
      }
      if (action.type === 'rendre' && player && !state.done.includes(player)) {
        return submit(state, player, ctx, sanitizeAnswers(state, action.answers))
      }
      if ((action.type === 'finir' || action.type === 'force') && ctx.host) {
        return startReview(state)
      }
      return state
    }

    case 'correction': {
      if (action.type === 'juger') {
        const voter = ctx.mode === 'local' ? TABLE : player
        // Personne ne juge sa propre réponse, même en trafiquant son téléphone.
        if (!voter || voter === action.player || !state.ids.includes(action.player)) return state
        const current = state.votes[state.category]?.[action.player] ?? {}
        const { [voter]: previous, ...others } = current
        const verdicts = previous === action.ok ? others : { ...others, [voter]: action.ok }
        return {
          ...state,
          votes: state.votes.map((votes, i) =>
            i === state.category ? { ...votes, [action.player]: verdicts } : votes,
          ),
        }
      }
      if (action.type === 'noter' && ctx.host && state.config.paper) {
        const row = state.marks[action.player]
        if (!row || ![0, 1, 2].includes(action.points)) return state
        return {
          ...state,
          marks: {
            ...state.marks,
            [action.player]: row.map((value, i) => (i === state.category ? action.points : value)),
          },
        }
      }
      if (action.type === 'categorie' && ctx.host) {
        const category = state.category + action.delta
        if (category < 0) return state
        if (category >= state.config.categories.length) return closeReview(state)
        return { ...state, category }
      }
      return state
    }

    case 'points':
      if (action.type !== 'suite' || !ctx.host) return state
      return state.lap >= state.config.laps
        ? { ...state, phase: 'fin' }
        : startLap(state, ctx, state.lap + 1)

    case 'fin':
      return state
  }
}

function waiting(state: S): PlayerId[] {
  if (state.phase !== 'ecriture' || state.config.paper) return []
  return state.ids.filter((id) => !state.done.includes(id))
}

export const engine: GameEngine<S, PetitBacAction, PetitBacView, PetitBacConfig> = {
  create(players, config, ctx, carry) {
    const ids = players.map((player) => player.id)
    const blank: S = {
      phase: 'lettre',
      round: carry.round,
      config: { ...config, paper: config.paper && ctx.mode === 'local' },
      ids,
      lap: 1,
      letter: '',
      used: [],
      endsAt: null,
      stoppedBy: null,
      answers: {},
      done: [],
      category: 0,
      votes: [],
      marks: {},
      gained: {},
      scores: carryScores(ids, carry.scores),
    }
    return startLap(blank, ctx, 1)
  },

  reduce,

  tick(state, ctx) {
    if (state.endsAt === null) return state
    if (state.phase === 'lettre' && ctx.mode === 'online' && ctx.now >= state.endsAt) {
      return startWriting(state, ctx)
    }
    if (state.phase !== 'ecriture' || ctx.now < state.endsAt + GRACE) return state
    const current = waiting(state)[0]
    if (inTurn(state, ctx.mode) && current) return submit(state, current, ctx)
    return startReview(state)
  },

  view(state, viewer) {
    const { config } = state
    const mine = viewer !== null && state.ids.includes(viewer)
    const points = state.phase === 'correction' ? categoryPoints(state, state.category) : {}
    return {
      phase: state.phase,
      waiting: waiting(state),
      scores: state.scores,
      round: state.round,
      lap: state.lap,
      laps: config.laps,
      letter: state.letter,
      categories: config.categories,
      endsAt: state.endsAt,
      seconds: state.stoppedBy ? STOP_DELAY / 1000 : config.seconds,
      stoppedBy: state.stoppedBy,
      paper: config.paper,
      canStop: config.stop,
      mine:
        mine && state.phase === 'ecriture'
          ? { answers: state.answers[viewer]!, done: state.done.includes(viewer) }
          : null,
      doneCount: state.done.length,
      category: state.category,
      sheet:
        state.phase === 'correction'
          ? state.ids.map((id) => {
              const verdicts = state.votes[state.category]?.[id] ?? {}
              return {
                player: id,
                ...judge(state, state.category, id),
                points: points[id] ?? 0,
                mine: verdicts[viewer ?? TABLE] ?? null,
              }
            })
          : null,
      gained: state.gained,
    }
  },

  handoff(state) {
    const to = waiting(state)[0]
    return to ? { to, key: `ecriture:${state.lap}:${to}`, why: 'Remplis tes catégories' } : null
  },
}
