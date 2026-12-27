import type { Drawing, Stroke } from '@/canvas/strokes'
import { sanitizeDrawing } from '@/canvas/strokes'
import type {
  ActionCtx,
  BaseView,
  CommonAction,
  GameEngine,
  PlayerId,
  Scores,
} from '@/core/engine'
import { pick, shuffle } from '@/core/random'
import { clean, sameAnswer } from '@/core/text'
import { addScores, carryScores, leaders, tally, type Votes } from '@/core/vote'
import topics from '@/data/faux-artiste.json'

export interface FauxArtisteConfig {
  /** Passages de chaque joueur sur la feuille. */
  laps: number
  /** 0 : un seul trait. Sinon, durée de dessin libre en secondes. */
  chrono: number
  secretVote: boolean
  /** Catégories retenues. Vide : toutes, sauf celles qui sont réservées aux adultes. */
  themes: string[]
}

export interface SignedStroke extends Stroke {
  by: PlayerId
}

export type Outcome =
  /** Démasqué, et il n'a pas trouvé le sujet. */
  | 'artistes'
  /** Démasqué, mais il a deviné. */
  | 'devine'
  /** Jamais démasqué. */
  | 'fuite'

interface Verdict {
  accused: PlayerId | null
  counts: Record<PlayerId, number>
}

export interface FauxArtisteState {
  phase: 'mots' | 'dessin' | 'vote' | 'verdict' | 'chance' | 'fin'
  round: number
  config: FauxArtisteConfig
  ids: PlayerId[]
  impostor: PlayerId
  topic: string
  category: string
  seen: PlayerId[]
  order: PlayerId[]
  turn: number
  strokes: SignedStroke[]
  votes: Votes
  verdict: Verdict | null
  guess: { text: string; close: boolean } | null
  outcome: Outcome | null
  gained: Scores
  scores: Scores
  endsAt: number | null
}

export type FauxArtisteAction =
  | { type: 'vu' }
  /** Premier contact avec la feuille, en mode chronométré. */
  | { type: 'commencer' }
  | { type: 'tracer'; strokes: Drawing }
  | { type: 'vote'; target: PlayerId }
  /** Accusation à main levée, en 1 téléphone. */
  | { type: 'accuser'; target: PlayerId | null }
  | { type: 'continuer' }
  | { type: 'deviner'; text: string }
  | { type: 'juger'; correct: boolean }

export interface FauxArtisteView extends BaseView {
  phase: FauxArtisteState['phase']
  round: number
  mine: { impostor: boolean; topic: string | null; seen: boolean } | null
  category: string
  order: PlayerId[]
  turn: number
  turns: number
  drawing: PlayerId | null
  chrono: number
  strokes: SignedStroke[]
  myVote: PlayerId | null
  secretVote: boolean
  verdict: Verdict | null
  guess: { text: string; close: boolean } | null
  /** Révélés une fois l'accusation tranchée. */
  impostor: PlayerId | null
  topic: string | null
  outcome: Outcome | null
  gained: Scores
  endsAt: number | null
}

type S = FauxArtisteState

export const POINTS = { artistes: 2, imposteur: 4 } as const

/** Marge laissée à un dessin pour arriver après la fin du chrono. */
const GRACE = 3_000

export const THEMES = topics.map(({ categorie, ambiance, sujets }) => ({
  id: categorie,
  hot: ambiance === 'hot',
  sujets,
}))

const turns = (state: S) => state.ids.length * state.config.laps
const drawer = (state: S) => state.order[state.turn % state.order.length] ?? null

function startDrawing(state: S): S {
  return { ...state, phase: 'dessin', turn: 0, strokes: [], endsAt: null }
}

function endTurn(state: S, strokes: Drawing = []): S {
  const by = drawer(state)!
  const next: S = {
    ...state,
    strokes: [...state.strokes, ...strokes.map((stroke) => ({ ...stroke, by }))],
    turn: state.turn + 1,
    endsAt: null,
  }
  return next.turn >= turns(state) ? { ...next, phase: 'vote', votes: {} } : next
}

function accuse(state: S, accused: PlayerId | null, counts: Record<PlayerId, number> = {}): S {
  return { ...state, phase: 'verdict', verdict: { accused, counts } }
}

function closeVote(state: S): S {
  const counts = tally(state.votes)
  const top = leaders(counts)
  // Pas d'accord entre vous : l'imposteur se glisse dans la brèche.
  return accuse(state, top.length === 1 ? top[0]! : null, counts)
}

function finish(state: S, outcome: Outcome): S {
  const gained: Scores =
    outcome === 'artistes'
      ? Object.fromEntries(
          state.ids.filter((id) => id !== state.impostor).map((id) => [id, POINTS.artistes]),
        )
      : { [state.impostor]: POINTS.imposteur }
  return { ...state, phase: 'fin', outcome, gained, scores: addScores(state.scores, gained) }
}

function reduce(state: S, action: FauxArtisteAction | CommonAction, ctx: ActionCtx): S {
  const { by } = ctx
  const playing = by !== null && state.ids.includes(by)

  switch (state.phase) {
    case 'mots': {
      if (action.type === 'vu' && playing && !state.seen.includes(by)) {
        const next = { ...state, seen: [...state.seen, by] }
        return next.seen.length === state.ids.length ? startDrawing(next) : next
      }
      return action.type === 'force' && ctx.host ? startDrawing(state) : state
    }

    case 'dessin': {
      const mine = by === drawer(state) || (ctx.mode === 'local' && ctx.host)
      if (action.type === 'commencer' && mine && state.config.chrono > 0 && !state.endsAt) {
        return { ...state, endsAt: ctx.now + state.config.chrono * 1000 }
      }
      if (action.type === 'tracer' && mine) {
        const strokes = sanitizeDrawing(action.strokes)
        // Un trait par passage, sauf en mode chronométré.
        const kept = state.config.chrono > 0 ? strokes.slice(0, 60) : strokes.slice(0, 1)
        return kept.length > 0 || state.config.chrono > 0 ? endTurn(state, kept) : state
      }
      return action.type === 'force' && ctx.host ? endTurn(state) : state
    }

    case 'vote': {
      if (action.type === 'vote' && playing && action.target !== by) {
        if (!state.ids.includes(action.target)) return state
        const next = { ...state, votes: { ...state.votes, [by]: action.target } }
        return state.ids.every((id) => next.votes[id]) ? closeVote(next) : next
      }
      if (action.type === 'accuser' && ctx.host && ctx.mode === 'local') {
        if (action.target !== null && !state.ids.includes(action.target)) return state
        return accuse(state, action.target)
      }
      return action.type === 'force' && ctx.host ? closeVote(state) : state
    }

    case 'verdict': {
      if (action.type !== 'continuer' || !ctx.host) return state
      return state.verdict?.accused === state.impostor
        ? { ...state, phase: 'chance' }
        : finish(state, 'fuite')
    }

    case 'chance': {
      if (action.type === 'deviner' && (by === state.impostor || ctx.host) && !state.guess) {
        const text = clean(action.text, 60)
        return text ? { ...state, guess: { text, close: sameAnswer(text, state.topic) } } : state
      }
      if (action.type === 'juger' && ctx.host) {
        return finish(state, action.correct ? 'devine' : 'artistes')
      }
      return action.type === 'force' && ctx.host ? finish(state, 'artistes') : state
    }

    case 'fin':
      return state
  }
}

function waiting(state: S): PlayerId[] {
  switch (state.phase) {
    case 'mots':
      return state.ids.filter((id) => !state.seen.includes(id))
    case 'dessin':
      return [drawer(state)!]
    case 'vote':
      return state.ids.filter((id) => !state.votes[id])
    case 'chance':
      return state.guess ? [] : [state.impostor]
    default:
      return []
  }
}

export const engine: GameEngine<S, FauxArtisteAction, FauxArtisteView, FauxArtisteConfig> = {
  create(players, config, ctx, carry) {
    const chosen = THEMES.filter(({ id }) => config.themes.includes(id))
    const pool = (chosen.length > 0 ? chosen : THEMES.filter(({ hot }) => !hot)).flatMap(
      ({ id, sujets }) => sujets.map((sujet) => ({ categorie: id, sujet })),
    )
    const [topic] = ctx.draw('faux-artiste', pool, 1, (item) => item.sujet)
    if (!topic) throw new Error('Aucun sujet')
    const ids = players.map((player) => player.id)
    return {
      phase: 'mots',
      round: carry.round,
      config,
      ids,
      impostor: pick(ctx.rng, ids),
      topic: topic.sujet,
      category: topic.categorie,
      seen: [],
      order: shuffle(ctx.rng, ids),
      turn: 0,
      strokes: [],
      votes: {},
      verdict: null,
      guess: null,
      outcome: null,
      gained: {},
      scores: carryScores(ids, carry.scores),
      endsAt: null,
    }
  },

  reduce,

  tick(state, ctx) {
    if (state.phase === 'dessin' && state.endsAt !== null && ctx.now >= state.endsAt + GRACE) {
      return endTurn(state)
    }
    return state
  },

  view(state, viewer) {
    const playing = viewer !== null && state.ids.includes(viewer)
    const impostor = playing && viewer === state.impostor
    const unmasked = state.phase === 'chance' || state.phase === 'fin'
    return {
      phase: state.phase,
      waiting: waiting(state),
      scores: state.scores,
      round: state.round,
      mine: playing
        ? { impostor, topic: impostor ? null : state.topic, seen: state.seen.includes(viewer) }
        : null,
      category: state.category,
      order: state.order,
      turn: state.turn,
      turns: turns(state),
      drawing: state.phase === 'dessin' ? drawer(state) : null,
      chrono: state.config.chrono,
      strokes: state.strokes,
      myVote: viewer ? (state.votes[viewer] ?? null) : null,
      secretVote: state.config.secretVote,
      verdict: state.verdict,
      guess: state.guess,
      impostor: unmasked ? state.impostor : null,
      topic: state.phase === 'fin' ? state.topic : null,
      outcome: state.outcome,
      gained: state.gained,
      endsAt: state.endsAt,
    }
  },

  handoff(state) {
    const to = waiting(state)[0]
    if (!to) return null
    if (state.phase === 'mots') return { to, key: `mots:${to}`, why: 'Découvre le sujet du dessin' }
    if (state.phase === 'vote' && state.config.secretVote) {
      return { to, key: `vote:${to}`, why: 'Vote en secret' }
    }
    return null
  },
}
