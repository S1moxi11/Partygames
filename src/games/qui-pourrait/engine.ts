import type {
  ActionCtx,
  BaseView,
  CommonAction,
  GameEngine,
  PlayerId,
  Scores,
} from '@/core/engine'
import { addScores, carryScores, leaders, tally, type Votes } from '@/core/vote'
import questions from '@/data/qui-pourrait.json'

export type Mood = keyof typeof questions

export const MOODS: { id: Mood; nom: string; note: string }[] = [
  { id: 'soft', nom: 'Soft', note: 'En famille, sans danger' },
  { id: 'amis', nom: 'Amis', note: 'On se connaît, on se charrie' },
  { id: 'soiree', nom: 'Soirée', note: 'Après minuit' },
  { id: 'trash', nom: 'Trash', note: 'Entre adultes consentants' },
]

export interface QuiPourraitConfig {
  moods: Mood[]
  count: number
  /** Montre qui a voté pour qui. */
  showVoters: boolean
}

interface Question {
  text: string
  mood: Mood
}

export interface QuiPourraitState {
  phase: 'question' | 'resultat' | 'fin'
  round: number
  config: QuiPourraitConfig
  ids: PlayerId[]
  questions: Question[]
  index: number
  votes: Votes
  /** Nombre de fois où chacun a été désigné. */
  hits: Scores
  /** Points de flair : avoir voté comme la majorité. */
  scores: Scores
  gained: Scores
}

export type QuiPourraitAction =
  | { type: 'vote'; target: PlayerId }
  /** 1 téléphone : la tablée indique qui a été le plus pointé du doigt. */
  | { type: 'designer'; targets: PlayerId[] }
  | { type: 'suivante' }

export interface QuiPourraitView extends BaseView {
  phase: QuiPourraitState['phase']
  round: number
  index: number
  total: number
  question: Question
  myVote: PlayerId | null
  result: {
    counts: Record<PlayerId, number>
    total: number
    winners: PlayerId[]
    votes: Votes | null
  } | null
  hits: Scores
  gained: Scores
}

type S = QuiPourraitState

function reveal(state: S): S {
  const winners = leaders(tally(state.votes))
  const gained = Object.fromEntries(
    Object.entries(state.votes)
      .filter(([, target]) => winners.includes(target))
      .map(([voter]) => [voter, 1]),
  )
  return {
    ...state,
    phase: 'resultat',
    hits: addScores(state.hits, Object.fromEntries(winners.map((id) => [id, 1]))),
    gained,
    scores: addScores(state.scores, gained),
  }
}

function advance(state: S): S {
  const index = state.index + 1
  if (index >= state.questions.length) return { ...state, phase: 'fin', votes: {}, gained: {} }
  return { ...state, phase: 'question', index, votes: {}, gained: {} }
}

function reduce(state: S, action: QuiPourraitAction | CommonAction, ctx: ActionCtx): S {
  const { by } = ctx

  if (state.phase === 'question') {
    if (action.type === 'vote' && ctx.mode === 'online' && by && state.ids.includes(by)) {
      if (!state.ids.includes(action.target)) return state
      const next = { ...state, votes: { ...state.votes, [by]: action.target } }
      return state.ids.every((id) => next.votes[id]) ? reveal(next) : next
    }
    if (action.type === 'designer' && ctx.host && ctx.mode === 'local') {
      const targets = [...new Set(action.targets)].filter((id) => state.ids.includes(id))
      const hits = Object.fromEntries(targets.map((id) => [id, 1]))
      return advance({ ...state, hits: addScores(state.hits, hits) })
    }
    if (action.type === 'suivante' && ctx.host) return advance(state)
    if (action.type === 'force' && ctx.host) {
      return Object.keys(state.votes).length > 0 ? reveal(state) : advance(state)
    }
    return state
  }

  if (state.phase === 'resultat' && action.type === 'suivante' && ctx.host) return advance(state)
  return state
}

export const engine: GameEngine<S, QuiPourraitAction, QuiPourraitView, QuiPourraitConfig> = {
  create(players, config, ctx, carry) {
    const moods = config.moods.length > 0 ? config.moods : (['soft'] as Mood[])
    const pool = moods.flatMap((mood) => questions[mood].map((text) => ({ text, mood })))
    const ids = players.map((player) => player.id)
    return {
      phase: 'question',
      round: carry.round,
      config,
      ids,
      questions: ctx.draw('qui-pourrait', pool, config.count, (question) => question.text),
      index: 0,
      votes: {},
      hits: carryScores(ids, undefined),
      scores: carryScores(ids, carry.scores),
      gained: {},
    }
  },

  reduce,

  view(state, viewer, mode) {
    const counts = tally(state.votes)
    const revealed = state.phase === 'resultat'
    return {
      phase: state.phase,
      waiting:
        state.phase === 'question' && mode === 'online'
          ? state.ids.filter((id) => !state.votes[id])
          : [],
      scores: state.scores,
      round: state.round,
      index: state.index,
      total: state.questions.length,
      question: state.questions[state.index]!,
      myVote: viewer ? (state.votes[viewer] ?? null) : null,
      result: revealed
        ? {
            counts,
            total: Object.keys(state.votes).length,
            winners: leaders(counts),
            votes: state.config.showVoters ? state.votes : null,
          }
        : null,
      hits: state.hits,
      gained: state.gained,
    }
  },
}
