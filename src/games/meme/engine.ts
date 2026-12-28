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
import { shuffle } from '@/core/random'
import { clean } from '@/core/text'
import { addScores, carryScores } from '@/core/vote'
import data from '@/data/meme.json'
import { isTemplate, templateOf, TEMPLATES } from './templates'

export type Note = 'up' | 'meh' | 'down'

export const POINTS: Record<Note, number> = { up: 2, meh: 1, down: 0 }

/** Laisse arriver les légendes envoyées à la dernière seconde. */
const GRACE = 1_500
/** Temps pour juger un mème. Sans lui, un absent bloquerait toute la table. */
export const VOTE_SECONDS = 25
/** Le temps de voir son vote s'allumer avant le mème suivant. */
const BEAT = 700

export interface MemeConfig {
  rounds: number
  /** Secondes pour écrire, 0 pour ne pas limiter. */
  seconds: number
  /** Un thème par manche, pour guider l'inspiration. */
  themed: boolean
}

export type Tally = Record<Note, number>

export interface Meme {
  author: PlayerId
  template: string
  texts: string[]
  tally: Tally
  points: number
}

export interface MemeState {
  phase: 'creation' | 'vote' | 'podium' | 'fin'
  round: number
  config: MemeConfig
  ids: PlayerId[]
  /** Manche en cours, à partir de 0. */
  turn: number
  template: string
  theme: string | null
  endsAt: number | null
  /** Légendes et brouillons. Seuls les joueurs de `done` ont validé. */
  texts: Record<PlayerId, string[]>
  done: PlayerId[]
  /** Auteurs des mèmes à juger, dans un ordre tiré au sort. */
  order: PlayerId[]
  at: number
  votes: Record<PlayerId, Note>
  tallies: Tally[]
  gained: Scores
  scores: Scores
  /** Tous les mèmes de la partie. Ceux de la manche sont à la fin. */
  album: Meme[]
}

export type MemeAction =
  | { type: 'legender'; texts: string[]; done: boolean }
  /** `meme` : le rang du mème jugé. Un vote en retard ne déborde pas sur le suivant. */
  | { type: 'noter'; meme: number; note: Note }
  /** 1 téléphone : pouces comptés à main levée. */
  | { type: 'compter'; meme: number; up: number; down: number }
  | { type: 'suite' }
  /** Écarte un modèle qui n'inspire personne, tant qu'aucun mème n'est validé. */
  | { type: 'passer' }

export interface MemeView extends BaseView {
  phase: MemeState['phase']
  round: number
  turn: number
  rounds: number
  template: string
  theme: string | null
  endsAt: number | null
  /** Durée de l'étape en cours, en secondes. */
  seconds: number
  texts: string[]
  done: boolean
  /** L'hôte peut encore changer de modèle. */
  swappable: boolean
  /** Mème à juger. Son auteur n'est connu que de lui-même. */
  meme: {
    index: number
    total: number
    texts: string[]
    mine: boolean
    note: Note | null
    votes: number
    voters: number
  } | null
  gained: Scores
  /** Podium : les mèmes de la manche. Fin : toute la partie. Du meilleur au pire. */
  results: Meme[]
}

type S = MemeState

const isNote = (value: unknown): value is Note =>
  value === 'up' || value === 'meh' || value === 'down'

const authorOf = (state: S): PlayerId => state.order[state.at]!

const votersOf = (state: S): PlayerId[] => state.ids.filter((id) => id !== authorOf(state))

export const byMerit = (a: Meme, b: Meme): number =>
  b.points - a.points || b.tally.up - a.tally.up || a.tally.down - b.tally.down

/** Pioche un modèle et, si l'on veut, un thème : jamais les mêmes d'une soirée à l'autre. */
function pickCard(config: MemeConfig, ctx: Ctx, avoid?: string): Pick<S, 'template' | 'theme'> {
  const pool = TEMPLATES.filter(({ id }) => id !== avoid)
  const [template] = ctx.draw('meme', pool, 1, ({ id }) => id)
  const [theme] = config.themed ? ctx.draw('meme', data.themes, 1, (item) => item) : []
  return { template: template!.id, theme: theme ?? null }
}

function limit(config: MemeConfig, ctx: Ctx): number | null {
  return config.seconds > 0 ? ctx.now + config.seconds * 1000 : null
}

function open(state: S, ctx: Ctx, turn: number): S {
  return {
    ...state,
    ...pickCard(state.config, ctx, state.template),
    phase: 'creation',
    turn,
    // Sur un seul téléphone, le temps part quand le joueur prend l'appareil.
    endsAt: ctx.mode === 'online' ? limit(state.config, ctx) : null,
    texts: {},
    done: [],
    order: [],
    at: 0,
    votes: {},
    tallies: [],
    gained: {},
  }
}

const hasMeme = (state: S, id: PlayerId): boolean => (state.texts[id] ?? []).some(Boolean)

/** Partie d'une version précédente : son image a disparu, ou ne s'écrit plus aux mêmes endroits. */
export function isOutdated({ template, texts, album }: S): boolean {
  const fits = (id: string, captions: string[]) =>
    isTemplate(id) && templateOf(id).zones.length === captions.length
  return !(
    isTemplate(template) &&
    Object.values(texts).every((captions) => fits(template, captions)) &&
    album.every((meme) => fits(meme.template, meme.texts))
  )
}

function judge(state: S, ctx: Ctx, at: number): S {
  if (at >= state.order.length) return close(state)
  return {
    ...state,
    phase: 'vote',
    at,
    votes: {},
    endsAt: ctx.mode === 'online' ? ctx.now + VOTE_SECONDS * 1000 : null,
  }
}

function closeCreation(state: S, ctx: Ctx): S {
  const order = shuffle(
    ctx.rng,
    state.ids.filter((id) => hasMeme(state, id)),
  )
  // Panne d'inspiration générale : on passe au modèle suivant sans perdre de manche.
  if (order.length === 0) return open(state, ctx, state.turn)
  return judge({ ...state, order }, ctx, 0)
}

function closeVote(state: S, ctx: Ctx, tally: Tally): S {
  return judge({ ...state, tallies: [...state.tallies, tally] }, ctx, state.at + 1)
}

function countVotes(state: S): Tally {
  const tally: Tally = { up: 0, meh: 0, down: 0 }
  for (const note of Object.values(state.votes)) tally[note] += 1
  return tally
}

/** Fin de manche : les points tombent et les auteurs signent. */
function close(state: S): S {
  const memes = state.order.map((author, i): Meme => {
    const tally = state.tallies[i]!
    const points = tally.up * POINTS.up + tally.meh * POINTS.meh
    return { author, template: state.template, texts: state.texts[author]!, tally, points }
  })
  const gained = Object.fromEntries(memes.map(({ author, points }) => [author, points]))
  return {
    ...state,
    // Une seule manche : son podium est déjà celui de la partie.
    phase: state.config.rounds > 1 ? 'podium' : 'fin',
    endsAt: null,
    votes: {},
    gained,
    scores: addScores(state.scores, gained),
    album: [...state.album, ...memes],
  }
}

function writing(state: S): PlayerId[] {
  return state.ids.filter((id) => !state.done.includes(id))
}

function reduceCreation(state: S, action: MemeAction | CommonAction, ctx: ActionCtx): S {
  const { by } = ctx
  if (ctx.host && action.type === 'passer') {
    // Trop tard dès qu'un mème est validé : son auteur perdrait tout.
    return state.done.length > 0 ? state : open(state, ctx, state.turn)
  }
  if (ctx.host && action.type === 'force') return closeCreation(state, ctx)
  if (ctx.mode === 'local' && action.type === 'taken' && state.endsAt === null) {
    const endsAt = limit(state.config, ctx)
    return endsAt === null ? state : { ...state, endsAt }
  }
  if (action.type !== 'legender' || by === null || !state.ids.includes(by)) return state

  const { zones } = templateOf(state.template)
  const texts = zones.map(({ max }, i) => clean(String(action.texts[i] ?? ''), max))
  const others = state.done.filter((id) => id !== by)
  const done = action.done && texts.some(Boolean) ? [...others, by] : others
  const same = texts.join('\n') === state.texts[by]?.join('\n')
  // Un brouillon renvoyé à l'identique ne mérite pas de réveiller tout le salon.
  if (same && done.length === state.done.length) return state
  const next: S = { ...state, texts: { ...state.texts, [by]: texts }, done }
  if (writing(next).length === 0) return closeCreation(next, ctx)
  // Le suivant n'a pas encore pris le téléphone.
  return ctx.mode === 'local' && done.length > state.done.length ? { ...next, endsAt: null } : next
}

function reduceVote(state: S, action: MemeAction | CommonAction, ctx: ActionCtx): S {
  if (ctx.host && action.type === 'force') return closeVote(state, ctx, countVotes(state))
  if (ctx.mode === 'local') {
    if (action.type !== 'compter' || !ctx.host || action.meme !== state.at) return state
    const voters = votersOf(state).length
    const up = Math.trunc(action.up)
    const down = Math.trunc(action.down)
    if (!(up >= 0 && down >= 0 && up + down <= voters)) return state
    return closeVote(state, ctx, { up, down, meh: voters - up - down })
  }

  const { by } = ctx
  if (action.type !== 'noter' || by === null || action.meme !== state.at) return state
  // Personne ne juge son propre mème, même avec une application trafiquée.
  if (!votersOf(state).includes(by) || !isNote(action.note)) return state
  if (state.votes[by] === action.note) return state
  const votes = { ...state.votes, [by]: action.note }
  const all = votersOf(state).every((id) => id in votes)
  const endsAt = all ? Math.min(state.endsAt ?? Infinity, ctx.now + BEAT) : state.endsAt
  return { ...state, votes, endsAt }
}

export const engine: GameEngine<S, MemeAction, MemeView, MemeConfig> = {
  create(players, config, ctx, carry) {
    const ids = players.map(({ id }) => id)
    const blank: S = {
      phase: 'creation',
      round: carry.round,
      config,
      ids,
      turn: 0,
      template: '',
      theme: null,
      endsAt: null,
      texts: {},
      done: [],
      order: [],
      at: 0,
      votes: {},
      tallies: [],
      gained: {},
      scores: carryScores(ids, carry.scores),
      album: [],
    }
    return open(blank, ctx, 0)
  },

  reduce(state, action, ctx) {
    switch (state.phase) {
      case 'creation':
        return reduceCreation(state, action, ctx)
      case 'vote':
        return reduceVote(state, action, ctx)
      case 'podium': {
        if ((action.type !== 'suite' && action.type !== 'force') || !ctx.host) return state
        const turn = state.turn + 1
        return turn < state.config.rounds ? open(state, ctx, turn) : { ...state, phase: 'fin' }
      }
      case 'fin':
        return state
    }
  },

  tick(state, ctx) {
    if (state.endsAt === null) return state
    if (state.phase === 'vote') {
      return ctx.now < state.endsAt ? state : closeVote(state, ctx, countVotes(state))
    }
    if (state.phase !== 'creation' || ctx.now < state.endsAt + GRACE) return state
    if (ctx.mode === 'online') return closeCreation(state, ctx)
    const done = [...state.done, ...writing(state).slice(0, 1)]
    const next: S = { ...state, done, endsAt: null }
    return writing(next).length === 0 ? closeCreation(next, ctx) : next
  },

  view(state, viewer, mode) {
    const { phase, order, at, album } = state
    const own = viewer !== null ? state.texts[viewer] : undefined
    return {
      phase,
      // Pendant le vote, la liste des absents trahirait l'auteur : lui seul ne vote pas.
      waiting: phase === 'creation' ? waiting(state, mode) : [],
      scores: state.scores,
      round: state.round,
      turn: state.turn,
      rounds: state.config.rounds,
      template: state.template,
      theme: state.theme,
      endsAt: state.endsAt,
      seconds: phase === 'vote' ? VOTE_SECONDS : state.config.seconds,
      texts: phase === 'creation' && own ? own : [],
      done: viewer !== null && state.done.includes(viewer),
      swappable: phase === 'creation' && state.done.length === 0,
      meme:
        phase === 'vote'
          ? {
              index: at,
              total: order.length,
              texts: state.texts[authorOf(state)]!,
              mine: viewer === authorOf(state),
              note: (viewer && state.votes[viewer]) || null,
              votes: Object.keys(state.votes).length,
              voters: votersOf(state).length,
            }
          : null,
      gained: phase === 'podium' ? state.gained : {},
      results:
        phase === 'podium'
          ? album.slice(album.length - order.length).sort(byMerit)
          : phase === 'fin'
            ? [...album].sort(byMerit)
            : [],
    }
  },

  handoff(state) {
    const to = state.phase === 'creation' && writing(state)[0]
    if (!to) return null
    return { to, key: `meme:${state.turn}:${state.template}:${to}`, why: 'Légende ce mème en secret' }
  },
}

function waiting(state: S, mode: PlayMode): PlayerId[] {
  const left = writing(state)
  return mode === 'local' ? left.slice(0, 1) : left
}
