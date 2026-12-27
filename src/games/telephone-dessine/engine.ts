import { sanitizeDrawing, type Drawing } from '@/canvas/strokes'
import type {
  ActionCtx,
  BaseView,
  CommonAction,
  Ctx,
  GameEngine,
  PlayMode,
  PlayerId,
} from '@/core/engine'
import { shuffle } from '@/core/random'
import { clean } from '@/core/text'
import data from '@/data/telephone-dessine.json'

export const TEXT_MAX = 90

/** Niveau de la soirée : phrases pour tous, réservées aux adultes, ou les deux. */
export type Ambiance = 'fun' | 'melange' | 'hot'

/** Phrases du niveau demandé. Rien d'osé ne sort sans l'avoir choisi. */
export function sentencesFor(level: Ambiance): string[] {
  const wanted = level === 'hot' ? 'hot' : 'fun'
  return data
    .filter(({ ambiance }) => level === 'melange' || ambiance === wanted)
    .map(({ texte }) => texte)
}

export interface TelephoneConfig {
  /** Première page : écrite par un joueur, ou tirée au hasard. */
  start: 'ecrire' | 'hasard'
  /** Secondes pour écrire, 0 pour ne pas limiter. */
  write: number
  /** Secondes pour dessiner, 0 pour ne pas limiter. */
  draw: number
  ambiance: Ambiance
}

export type PageKind = 'texte' | 'dessin'

export type Page =
  | { kind: 'texte'; by: PlayerId | null; text: string }
  | { kind: 'dessin'; by: PlayerId | null; art: Drawing }

export interface TelephoneState {
  phase: 'travail' | 'album' | 'fin'
  round: number
  config: TelephoneConfig
  order: PlayerId[]
  /** Une chaîne par joueur à plusieurs téléphones, une seule sinon. */
  books: Page[][]
  step: number
  /** Travaux de l'étape en cours, même inachevés : rien ne se perd si un téléphone s'éteint. */
  drafts: Record<PlayerId, Page>
  done: PlayerId[]
  endsAt: number | null
  album: { book: number; page: number }
  scores: Record<string, never>
}

export type TelephoneAction =
  | { type: 'brouillon'; text?: string; art?: Drawing }
  | { type: 'rendre'; text?: string; art?: Drawing }
  /** Reprend un travail déjà rendu, tant que les autres n'ont pas fini. */
  | { type: 'retoucher' }
  | { type: 'page'; delta: 1 | -1 }
  | { type: 'terminer' }

export interface TelephoneView extends BaseView {
  phase: TelephoneState['phase']
  round: number
  ambiance: Ambiance
  step: number
  steps: number
  endsAt: number | null
  task: {
    kind: PageKind
    /** Ce qu'il faut dessiner ou décrire. `null` : première phrase. */
    previous: Page | null
    done: boolean
    limit: number
  } | null
  doneCount: number
  album: {
    index: number
    total: number
    owner: PlayerId | null
    pages: Page[]
    length: number
  } | null
  books: Page[][] | null
}

type S = TelephoneState

const GRACE = 3_500

export function kindOf(config: TelephoneConfig, step: number): PageKind {
  return (step % 2 === 0) === (config.start === 'ecrire') ? 'texte' : 'dessin'
}

/** Chaque joueur touche chaque chaîne une seule fois. */
const workerOf = (state: S, book: number, step = state.step) =>
  state.order[(book + step) % state.order.length]!

const bookOf = (state: S, id: PlayerId) =>
  state.books.findIndex((_, book) => workerOf(state, book) === id)

const workers = (state: S) => state.books.map((_, book) => workerOf(state, book))

const limitOf = (config: TelephoneConfig, step: number) =>
  kindOf(config, step) === 'texte' ? config.write : config.draw

function deadline(state: S, ctx: Ctx, step: number): number | null {
  const limit = limitOf(state.config, step)
  return limit > 0 ? ctx.now + limit * 1000 : null
}

function makePage(kind: PageKind, by: PlayerId, input: { text?: unknown; art?: unknown }): Page {
  return kind === 'texte'
    ? { kind, by, text: clean(input.text, TEXT_MAX) }
    : { kind, by, art: sanitizeDrawing(input.art) }
}

function closeStep(state: S, ctx: Ctx): S {
  const kind = kindOf(state.config, state.step)
  const books = state.books.map((pages, book) => {
    const by = workerOf(state, book)
    return [...pages, state.drafts[by] ?? makePage(kind, by, {})]
  })
  const step = state.step + 1
  const next: S = { ...state, books, step, drafts: {}, done: [], endsAt: null }
  if (step >= state.order.length) return { ...next, phase: 'album', album: { book: 0, page: 0 } }
  // En 1 téléphone, le chrono attend que le joueur suivant ait l'appareil en main.
  return ctx.mode === 'local' ? next : { ...next, endsAt: deadline(state, ctx, step) }
}

function reduce(state: S, action: TelephoneAction | CommonAction, ctx: ActionCtx): S {
  const { by } = ctx

  if (state.phase === 'travail') {
    if (action.type === 'force' && ctx.host) return closeStep(state, ctx)
    if (!by || !workers(state).includes(by)) return state
    if (action.type === 'taken' && ctx.mode === 'local' && state.endsAt === null) {
      const endsAt = deadline(state, ctx, state.step)
      return endsAt === null ? state : { ...state, endsAt }
    }
    if (action.type === 'retoucher') {
      if (!state.done.includes(by)) return state
      return { ...state, done: state.done.filter((id) => id !== by) }
    }
    if (action.type !== 'rendre' && action.type !== 'brouillon') return state
    if (state.done.includes(by)) return state

    const page = makePage(kindOf(state.config, state.step), by, action)
    const drafts = { ...state.drafts, [by]: page }
    if (action.type === 'brouillon') return { ...state, drafts }
    const next = { ...state, drafts, done: [...state.done, by] }
    return next.done.length === state.books.length ? closeStep(next, ctx) : next
  }

  if (state.phase === 'album' && ctx.host) {
    if (action.type === 'terminer') return { ...state, phase: 'fin' }
    if (action.type !== 'page') return state
    const { book, page } = state.album
    const length = state.books[book]!.length
    if (action.delta === -1) {
      if (page > 0) return { ...state, album: { book, page: page - 1 } }
      if (book === 0) return state
      return { ...state, album: { book: book - 1, page: state.books[book - 1]!.length - 1 } }
    }
    if (page + 1 < length) return { ...state, album: { book, page: page + 1 } }
    if (book + 1 < state.books.length) return { ...state, album: { book: book + 1, page: 0 } }
    return { ...state, phase: 'fin' }
  }

  return state
}

function waiting(state: S): PlayerId[] {
  return state.phase === 'travail' ? workers(state).filter((id) => !state.done.includes(id)) : []
}

export const engine: GameEngine<S, TelephoneAction, TelephoneView, TelephoneConfig> = {
  create(players, config, ctx, carry) {
    const ids = players.map((player) => player.id)
    const count = ctx.mode === 'local' ? 1 : ids.length
    const openings =
      config.start === 'hasard'
        ? ctx.draw('telephone', sentencesFor(config.ambiance), count, (item) => item)
        : []
    const state: S = {
      phase: 'travail',
      round: carry.round,
      config,
      // En 1 téléphone, on suit l'ordre de la table en changeant de premier joueur à chaque chaîne.
      order:
        ctx.mode === 'local'
          ? ids.map((_, i) => ids[(i + carry.round - 1) % ids.length]!)
          : shuffle(ctx.rng, ids),
      books: Array.from({ length: count }, (_, i) => {
        const text = openings[i]
        return text ? [{ kind: 'texte', by: null, text }] : []
      }),
      step: 0,
      drafts: {},
      done: [],
      endsAt: null,
      album: { book: 0, page: 0 },
      scores: {},
    }
    return ctx.mode === 'local' ? state : { ...state, endsAt: deadline(state, ctx, 0) }
  },

  reduce,

  tick(state, ctx) {
    if (state.phase === 'travail' && state.endsAt !== null && ctx.now >= state.endsAt + GRACE) {
      return closeStep(state, ctx)
    }
    return state
  },

  view(state, viewer, _mode: PlayMode) {
    const book = viewer && state.phase === 'travail' ? bookOf(state, viewer) : -1
    const { album } = state
    return {
      phase: state.phase,
      waiting: waiting(state),
      scores: {},
      round: state.round,
      ambiance: state.config.ambiance,
      step: state.step,
      steps: state.order.length,
      endsAt: state.endsAt,
      task:
        viewer && book >= 0
          ? {
              kind: kindOf(state.config, state.step),
              previous: anonymous(state.books[book]!.at(-1) ?? null),
              done: state.done.includes(viewer),
              limit: limitOf(state.config, state.step),
            }
          : null,
      doneCount: state.done.length,
      album:
        state.phase === 'album'
          ? {
              index: album.book,
              total: state.books.length,
              owner: state.books[album.book]!.find((page) => page.by)?.by ?? null,
              pages: state.books[album.book]!.slice(0, album.page + 1),
              length: state.books[album.book]!.length,
            }
          : null,
      books: state.phase === 'fin' ? state.books : null,
    }
  },

  handoff(state) {
    const to = waiting(state)[0]
    if (!to) return null
    const kind = kindOf(state.config, state.step)
    const first = state.books[0]!.length === 0
    const why = first
      ? 'Écris une phrase absurde'
      : kind === 'dessin'
        ? 'Dessine la phrase que tu vas lire'
        : 'Décris le dessin que tu vas voir'
    return { to, key: `etape:${state.step}`, why }
  },
}

/** Pendant le jeu, on ne sait pas de qui vient la page reçue. */
function anonymous(page: Page | null): Page | null {
  return page && { ...page, by: null }
}
