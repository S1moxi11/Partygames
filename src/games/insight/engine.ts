import type {
  ActionCtx,
  BaseView,
  CommonAction,
  Ctx,
  GameEngine,
  PlayMode,
  Player,
  PlayerId,
  Scores,
} from '@/core/engine'
import { withName } from '@/core/french'
import { shuffle } from '@/core/random'
import { clean, normalize, sameAnswer } from '@/core/text'
import { addScores, carryScores, leaders, tally, type Votes } from '@/core/vote'
import questions from '@/data/insight.json'

export type Mood = 'chill' | 'fun' | 'profond' | 'soiree'

/**
 * Quatre façons de jouer une question :
 * - `auteurs` : tout le monde répond, puis chacun relie les réponses à leurs auteurs ;
 * - `cible` : une seule personne répond, les autres parient sur sa réponse ;
 * - `portrait` : les autres écrivent à son sujet, elle choisit la meilleure réponse ;
 * - `qui` : on désigne quelqu'un.
 */
export type Format = 'auteurs' | 'cible' | 'portrait' | 'qui'

export const MOODS: { id: Mood; nom: string; note: string }[] = [
  { id: 'chill', nom: 'Chill', note: 'Petites manies et grands canapés' },
  { id: 'fun', nom: 'Fun', note: 'Absurde, avec une once de vérité' },
  { id: 'profond', nom: 'Profond', note: 'On baisse la lumière et la garde' },
  { id: 'soiree', nom: 'Soirée', note: 'Dossiers, crushs et fins de nuit' },
]

export const FORMATS: { id: Format; nom: string; note: string; min: number }[] = [
  { id: 'auteurs', nom: 'Qui a écrit ça ?', note: 'Relier chaque réponse à son auteur', min: 3 },
  { id: 'cible', nom: 'Devine sa réponse', note: 'Se mettre dans la tête de quelqu’un', min: 2 },
  { id: 'portrait', nom: 'Le portrait', note: 'Écrire sur quelqu’un, qui choisit', min: 3 },
  { id: 'qui', nom: 'Qui d’entre nous ?', note: 'Désigner quelqu’un et assumer', min: 3 },
]

const KIND = { auteurs: 'toi', cible: 'toi', portrait: 'nom', qui: 'qui' } as const

export const ANSWER_MAX = 80
/** Au-delà, relier les réponses devient un travail. Les auteurs montrés tournent. */
export const CARDS_MAX = 6
export const POINTS = { auteurs: 1, cible: 2, lisible: 1, portrait: 2, qui: 1 } as const

/** Laisse arriver les réponses envoyées à la dernière seconde. */
const GRACE = 1_500
/** En dessous, une statistique ne veut rien dire. */
const TRIES_MIN = 3
const QUOTES_MAX = 6

export interface InsightConfig {
  moods: Mood[]
  formats: Format[]
  count: number
  /** Secondes pour répondre, 0 pour ne pas limiter. */
  seconds: number
}

interface Question {
  text: string
  mood: Mood
  format: Format
  /** Personne dont on parle, ou à qui l'on pose la question. */
  target: PlayerId | null
}

export interface Rate {
  tries: number
  hits: number
}

export interface Quote {
  question: string
  text: string
  author: PlayerId
  about: PlayerId
}

export interface InsightState {
  phase: 'question' | 'devine' | 'juge' | 'revele' | 'fin'
  round: number
  config: InsightConfig
  ids: PlayerId[]
  questions: Question[]
  index: number
  endsAt: number | null
  /** Réponses et brouillons. Seuls les joueurs de `done` ont validé. */
  answers: Record<PlayerId, string>
  votes: Votes
  /** Auteurs des réponses étalées sur la table, dans un ordre tiré au sort. */
  cards: PlayerId[]
  /** guesses[devineur][carte] = auteur supposé */
  guesses: Record<PlayerId, Record<number, PlayerId>>
  done: PlayerId[]
  /** Portrait : réponse préférée. */
  best: PlayerId | null
  /** Cible : ceux qui ont vu juste. */
  right: PlayerId[]
  /** Cartes dont l'auteur est révélé. */
  shown: number
  gained: Scores
  scores: Scores
  /** Fois où chacun a été montré, pour que les auteurs tournent. */
  featured: Scores
  /** À quel point chacun se laisse deviner, et devine les autres. */
  known: Record<PlayerId, Rate>
  flair: Record<PlayerId, Rate>
  /** Fois où chacun a été désigné, et portraits préférés signés par chacun. */
  named: Scores
  loved: Scores
  quotes: Quote[]
}

export type InsightAction =
  | { type: 'ecrire'; text: string; done: boolean }
  | { type: 'voter'; target: PlayerId }
  | { type: 'associer'; guesses: Record<number, PlayerId>; done: boolean }
  /** Cible : qui a vu juste. */
  | { type: 'juger'; right: PlayerId[] }
  /** Portrait : la réponse préférée. */
  | { type: 'elire'; card: number }
  /** 1 téléphone : la tablée montre quelqu'un du doigt. */
  | { type: 'designer'; targets: PlayerId[] }
  | { type: 'suite' }
  | { type: 'passer' }

export interface CardView {
  text: string
  mine: boolean
  /** `null` tant que l'auteur n'est pas révélé. */
  author: PlayerId | null
  /** Ceux qui l'ont reconnu. */
  found: PlayerId[]
}

export interface Award {
  kind: 'flair' | 'livre' | 'mystere' | 'plume' | 'vedette'
  players: PlayerId[]
  /** Réussites et tentatives, ou simple compte quand `tries` vaut 0. */
  hits: number
  tries: number
}

export interface InsightView extends BaseView {
  phase: InsightState['phase']
  round: number
  index: number
  total: number
  question: Question
  endsAt: number | null
  seconds: number
  /** Cette personne doit écrire, voter ou relier en ce moment. */
  active: boolean
  answer: string
  done: boolean
  vote: PlayerId | null
  guesses: Record<number, PlayerId>
  cards: CardView[]
  shown: number
  best: number | null
  /** Cible : la réponse, connue de son auteur puis de tout le monde. */
  truth: string | null
  /** Cible : ce que les autres ont parié. */
  bets: { player: PlayerId; text: string; right: boolean }[]
  /** Qui : répartition des voix. */
  result: { counts: Record<PlayerId, number>; votes: Votes; winners: PlayerId[] } | null
  gained: Scores
  awards: Award[]
  quotes: Quote[]
}

type S = InsightState

const current = (state: S): Question => state.questions[state.index]!

export function playable(config: InsightConfig, players: number): Format[] {
  const formats = FORMATS.filter(({ id, min }) => config.formats.includes(id) && players >= min)
  // À deux, il ne reste que les questions qui se jouent à deux.
  return formats.length > 0 ? formats.map(({ id }) => id) : ['cible']
}

function plan(players: Player[], config: InsightConfig, ctx: Ctx): Question[] {
  const formats = shuffle(ctx.rng, playable(config, players.length))
  const order = Array.from({ length: config.count }, (_, i) => formats[i % formats.length]!)
  const moods = config.moods.length > 0 ? config.moods : MOODS.map(({ id }) => id)

  const decks = Object.fromEntries(
    (['toi', 'nom', 'qui'] as const).map((kind) => {
      const pool = questions.filter(
        ({ type, ambiance }) => type === kind && moods.includes(ambiance as Mood),
      )
      const count = order.filter((format) => KIND[format] === kind).length
      return [kind, ctx.draw('insight', pool, count, ({ texte }) => texte)]
    }),
  )

  // Chacun passe sous le projecteur à son tour.
  const targets = shuffle(ctx.rng, players)
  let turn = 0
  return order.flatMap((format): Question[] => {
    const card = decks[KIND[format]]!.pop()
    if (!card) return []
    const target =
      format === 'cible' || format === 'portrait' ? targets[turn++ % targets.length]! : null
    return [
      {
        text: withName(card.texte, target?.name ?? ''),
        mood: card.ambiance as Mood,
        format,
        target: target?.id ?? null,
      },
    ]
  })
}

/** Joueurs dont la question attend une réponse écrite ou un vote. */
function writers(state: S, mode: PlayMode): PlayerId[] {
  const { format, target } = current(state)
  if (mode === 'local') {
    if (format === 'auteurs') return state.ids
    return format === 'cible' ? [target!] : []
  }
  return format === 'portrait' ? state.ids.filter((id) => id !== target) : state.ids
}

const hasReplied = (state: S, id: PlayerId) =>
  current(state).format === 'qui' ? id in state.votes : state.done.includes(id)

function timed(state: S, ctx: Ctx): number | null {
  return state.config.seconds > 0 && ctx.mode === 'online'
    ? ctx.now + state.config.seconds * 1000
    : null
}

function open(state: S, ctx: Ctx, index: number): S {
  const next: S = {
    ...state,
    phase: 'question',
    index,
    answers: {},
    votes: {},
    cards: [],
    guesses: {},
    done: [],
    best: null,
    right: [],
    shown: 0,
    gained: {},
  }
  return { ...next, endsAt: timed(next, ctx) }
}

/** Compte les points de la question, puis passe à la suivante. */
function advance(state: S, ctx: Ctx): S {
  const next = { ...state, scores: addScores(state.scores, state.gained) }
  return state.index + 1 < state.questions.length
    ? open(next, ctx, state.index + 1)
    : { ...next, phase: 'fin', endsAt: null, gained: {} }
}

const point = (ids: readonly PlayerId[], points: number): Scores =>
  Object.fromEntries(ids.map((id) => [id, points]))

function note(rates: Record<PlayerId, Rate>, id: PlayerId, tries: number, hits: number) {
  const before = rates[id] ?? { tries: 0, hits: 0 }
  return { ...rates, [id]: { tries: before.tries + tries, hits: before.hits + hits } }
}

// ─── Fin d'une étape ─────────────────────────────────────────────────────

/** Deux réponses identiques ont deux auteurs acceptables. */
const isAuthor = (state: S, card: number, guess: PlayerId | undefined): boolean => {
  const author = state.cards[card]!
  if (guess === undefined) return false
  return (
    guess === author ||
    (guess in state.answers &&
      normalize(state.answers[guess]!) === normalize(state.answers[author]!))
  )
}

function closeQuestion(state: S, ctx: Ctx): S {
  const { format, target } = current(state)
  const replied = state.ids.filter((id) => state.answers[id])
  const later = { ...state, endsAt: null, done: [] }

  switch (format) {
    case 'auteurs': {
      if (replied.length < 2) return advance(state, ctx)
      const times = (id: PlayerId) => state.featured[id] ?? 0
      const cards = shuffle(
        ctx.rng,
        shuffle(ctx.rng, replied)
          .sort((a, b) => times(a) - times(b))
          .slice(0, CARDS_MAX),
      )
      const next = { ...later, cards, featured: addScores(state.featured, point(cards, 1)) }
      // Sur un seul téléphone, on devine à voix haute.
      if (ctx.mode === 'local') return { ...next, phase: 'revele' }
      return { ...next, phase: 'devine', endsAt: timed(next, ctx) }
    }
    case 'cible': {
      if (!state.answers[target!]) return advance(state, ctx)
      if (ctx.mode === 'local') return { ...later, phase: 'devine' }
      const right = replied.filter(
        (id) => id !== target && sameAnswer(state.answers[id]!, state.answers[target!]!),
      )
      return replied.length > 1
        ? { ...later, phase: 'juge', right }
        : { ...later, phase: 'revele' }
    }
    case 'portrait': {
      const cards = shuffle(
        ctx.rng,
        replied.filter((id) => id !== target),
      )
      return cards.length > 0 ? { ...later, phase: 'juge', cards } : advance(state, ctx)
    }
    case 'qui': {
      const winners = leaders(tally(state.votes))
      if (winners.length === 0) return advance(state, ctx)
      const agreed = Object.keys(state.votes).filter((id) => winners.includes(state.votes[id]!))
      return {
        ...later,
        phase: 'revele',
        named: addScores(state.named, point(winners, 1)),
        gained: point(agreed, POINTS.qui),
      }
    }
  }
}

function closeMatching(state: S): S {
  let { known, flair } = state
  let gained: Scores = {}
  for (const id of state.ids) {
    const cards = state.cards.map((author, card) => ({ author, card })).filter(({ author }) => author !== id)
    // Une personne partie en cuisine ne fausse pas les statistiques.
    if (!state.guesses[id]) continue
    const hits = cards.filter(({ card }) => isAuthor(state, card, state.guesses[id]![card]))
    for (const { author, card } of cards) {
      known = note(known, author, 1, isAuthor(state, card, state.guesses[id]![card]) ? 1 : 0)
    }
    flair = note(flair, id, cards.length, hits.length)
    gained = addScores(gained, { [id]: hits.length * POINTS.auteurs })
  }
  return { ...state, phase: 'revele', endsAt: null, known, flair, gained }
}

function closeJudging(state: S, right: readonly PlayerId[], bettors: readonly PlayerId[]): S {
  const target = current(state).target!
  const found = bettors.filter((id) => right.includes(id))
  let { flair } = state
  for (const id of bettors) flair = note(flair, id, 1, found.includes(id) ? 1 : 0)
  return {
    ...state,
    phase: 'revele',
    right: found,
    flair,
    known: note(state.known, target, bettors.length, found.length),
    gained: {
      ...point(found, POINTS.cible),
      // Se laisser deviner, c'est avoir répondu franchement.
      ...(found.length > 0 ? { [target]: POINTS.lisible } : {}),
    },
  }
}

function closePortrait(state: S, best: PlayerId | null): S {
  const { text, target } = current(state)
  if (best === null) return { ...state, phase: 'revele' }
  const quote = { question: text, text: state.answers[best]!, author: best, about: target! }
  return {
    ...state,
    phase: 'revele',
    best,
    gained: point([best], POINTS.portrait),
    loved: addScores(state.loved, point([best], 1)),
    quotes: [...state.quotes, quote].slice(-QUOTES_MAX),
  }
}

/** Paris écrits par les autres joueurs au sujet de la cible. */
const bettors = (state: S) =>
  state.ids.filter((id) => id !== current(state).target && state.answers[id])

// ─── Actions ─────────────────────────────────────────────────────────────

function cleanGuesses(state: S, by: PlayerId, raw: unknown): Record<number, PlayerId> {
  if (typeof raw !== 'object' || raw === null) return {}
  return Object.fromEntries(
    Object.entries(raw).filter(
      ([card, author]) =>
        state.cards[Number(card)] !== undefined &&
        state.cards[Number(card)] !== by &&
        author !== by &&
        state.ids.includes(author),
    ),
  )
}

function reduceQuestion(state: S, action: InsightAction | CommonAction, ctx: ActionCtx): S {
  const { by } = ctx
  const { format, target } = current(state)
  const expected = writers(state, ctx.mode)

  if (ctx.host && action.type === 'passer') return advance({ ...state, gained: {} }, ctx)
  if (ctx.host && action.type === 'force') return closeQuestion(state, ctx)

  if (ctx.mode === 'local' && action.type === 'designer' && ctx.host && expected.length === 0) {
    const targets = [...new Set(action.targets)].filter((id) => state.ids.includes(id))
    if (format === 'qui') {
      return advance({ ...state, named: addScores(state.named, point(targets, 1)) }, ctx)
    }
    const best = targets.filter((id) => id !== target)
    const gained = point(best, POINTS.portrait)
    return advance({ ...state, gained, loved: addScores(state.loved, point(best, 1)) }, ctx)
  }

  if (by === null || !expected.includes(by)) return state
  if (action.type === 'voter' && format === 'qui') {
    if (!state.ids.includes(action.target)) return state
    const next = { ...state, votes: { ...state.votes, [by]: action.target } }
    return expected.every((id) => hasReplied(next, id)) ? closeQuestion(next, ctx) : next
  }
  if (action.type === 'ecrire' && format !== 'qui') {
    const text = clean(action.text, ANSWER_MAX)
    const done = action.done && text !== ''
    const others = state.done.filter((id) => id !== by)
    const next: S = {
      ...state,
      answers: { ...state.answers, [by]: text },
      done: done ? [...others, by] : others,
    }
    return expected.every((id) => hasReplied(next, id)) ? closeQuestion(next, ctx) : next
  }
  return state
}

function reduce(state: S, action: InsightAction | CommonAction, ctx: ActionCtx): S {
  const { by } = ctx
  if (state.phase === 'fin') return state
  if (state.phase === 'question') return reduceQuestion(state, action, ctx)

  const { format, target } = current(state)
  const local = ctx.mode === 'local'

  if (state.phase === 'devine') {
    if (local) return action.type === 'suite' && ctx.host ? { ...state, phase: 'juge' } : state
    if (action.type === 'force' && ctx.host) return closeMatching(state)
    if (action.type !== 'associer' || by === null || !state.ids.includes(by)) return state
    const others = state.done.filter((id) => id !== by)
    const next: S = {
      ...state,
      guesses: { ...state.guesses, [by]: cleanGuesses(state, by, action.guesses) },
      done: action.done ? [...others, by] : others,
    }
    return next.done.length === state.ids.length ? closeMatching(next) : next
  }

  if (state.phase === 'juge') {
    if (local) {
      if (action.type !== 'juger' || !ctx.host) return state
      const others = state.ids.filter((id) => id !== target)
      return advance(closeJudging(state, action.right, others), ctx)
    }
    if (action.type === 'force' && ctx.host) {
      return format === 'cible'
        ? closeJudging(state, state.right, bettors(state))
        : closePortrait(state, null)
    }
    if (by !== target) return state
    if (action.type === 'juger' && format === 'cible') {
      return closeJudging(state, action.right, bettors(state))
    }
    if (action.type === 'elire' && format === 'portrait' && state.cards[action.card]) {
      return closePortrait(state, state.cards[action.card]!)
    }
    return state
  }

  if ((action.type !== 'suite' && action.type !== 'force') || !ctx.host) return state
  return format === 'auteurs' && state.shown < state.cards.length
    ? { ...state, shown: state.shown + 1 }
    : advance(state, ctx)
}

// ─── Vue ─────────────────────────────────────────────────────────────────

function waiting(state: S, mode: PlayMode): PlayerId[] {
  switch (state.phase) {
    case 'question':
      return writers(state, mode).filter((id) => !hasReplied(state, id))
    case 'devine':
      return mode === 'online' ? state.ids.filter((id) => !state.done.includes(id)) : []
    case 'juge':
      return mode === 'online' ? [current(state).target!] : []
    default:
      return []
  }
}

/** Joueurs au meilleur taux, ou au pire, avec assez d'essais pour que ça compte. */
function extreme(rates: Record<PlayerId, Rate>, best: boolean): Omit<Award, 'kind'> | null {
  const rows = Object.entries(rates).filter(([, { tries }]) => tries >= TRIES_MIN)
  if (rows.length < 2) return null
  const ratio = ({ hits, tries }: Rate) => hits / tries
  const values = rows.map(([, rate]) => ratio(rate))
  // Tout le monde à égalité : rien à raconter.
  if (Math.max(...values) === Math.min(...values)) return null
  const edge = best ? Math.max(...values) : Math.min(...values)
  const winners = rows.filter(([, rate]) => ratio(rate) === edge)
  return { players: winners.map(([id]) => id), ...winners[0]![1] }
}

function most(counts: Scores): Omit<Award, 'kind'> | null {
  const players = leaders(counts)
  if (players.length === 0) return null
  return { players, hits: counts[players[0]!]!, tries: 0 }
}

function awards(state: S): Award[] {
  const found: [Award['kind'], Omit<Award, 'kind'> | null][] = [
    ['flair', extreme(state.flair, true)],
    ['livre', extreme(state.known, true)],
    ['mystere', extreme(state.known, false)],
    ['plume', most(state.loved)],
    ['vedette', most(state.named)],
  ]
  return found.flatMap(([kind, award]) => (award ? [{ kind, ...award }] : []))
}

export const engine: GameEngine<S, InsightAction, InsightView, InsightConfig> = {
  create(players, config, ctx, carry) {
    const ids = players.map((player) => player.id)
    const blank: S = {
      phase: 'question',
      round: carry.round,
      config,
      ids,
      questions: plan(players, config, ctx),
      index: 0,
      endsAt: null,
      answers: {},
      votes: {},
      cards: [],
      guesses: {},
      done: [],
      best: null,
      right: [],
      shown: 0,
      gained: {},
      scores: carryScores(ids, carry.scores),
      featured: {},
      known: {},
      flair: {},
      named: {},
      loved: {},
      quotes: [],
    }
    return open(blank, ctx, 0)
  },

  reduce,

  tick(state, ctx) {
    if (state.endsAt === null || ctx.now < state.endsAt + GRACE) return state
    if (state.phase === 'question') return closeQuestion(state, ctx)
    if (state.phase === 'devine') return closeMatching(state)
    return state
  },

  view(state, viewer, mode) {
    const { phase, answers } = state
    const question = current(state)
    const { format, target } = question
    const over = phase === 'revele'
    const pending = waiting(state, mode)
    const open = phase === 'question' && writers(state, mode)
    const judging = phase === 'juge'
    const told = over || (judging && mode === 'local')
    return {
      phase,
      waiting: pending,
      scores: state.scores,
      round: state.round,
      index: state.index,
      total: state.questions.length,
      question,
      endsAt: state.endsAt,
      seconds: state.config.seconds,
      active:
        viewer !== null &&
        (open ? open.includes(viewer) : judging ? viewer === target : phase === 'devine'),
      answer: (viewer && answers[viewer]) || '',
      done: viewer !== null && hasReplied(state, viewer),
      vote: (viewer && state.votes[viewer]) || null,
      guesses: (viewer && state.guesses[viewer]) || {},
      cards: state.cards.map((author, card): CardView => {
        const revealed = over && (format === 'portrait' || card < state.shown)
        return {
          text: answers[author]!,
          mine: author === viewer,
          author: revealed ? author : null,
          found: revealed
            ? state.ids.filter((id) => id !== author && isAuthor(state, card, state.guesses[id]?.[card]))
            : [],
        }
      }),
      shown: state.shown,
      best: over && state.best !== null ? state.cards.indexOf(state.best) : null,
      truth:
        format === 'cible' && (told || (judging && viewer === target)) ? answers[target!]! : null,
      bets:
        format === 'cible' && mode === 'online' && (judging || over)
          ? bettors(state).map((player) => ({
              player,
              text: answers[player]!,
              // Le rapprochement automatique ne se montre qu'à la personne concernée.
              right: (over || viewer === target) && state.right.includes(player),
            }))
          : [],
      result:
        format === 'qui' && over
          ? {
              counts: tally(state.votes),
              votes: state.votes,
              winners: leaders(tally(state.votes)),
            }
          : null,
      // Les points d'une série de cartes ne tombent qu'avec la dernière.
      gained: format === 'auteurs' && state.shown < state.cards.length ? {} : state.gained,
      awards: phase === 'fin' ? awards(state) : [],
      quotes: phase === 'fin' ? state.quotes : [],
    }
  },

  handoff(state) {
    const to = state.phase === 'question' && waiting(state, 'local')[0]
    if (!to) return null
    const why = current(state).format === 'cible' ? 'Une question rien que pour toi' : 'Réponds en secret'
    return { to, key: `question:${state.index}:${to}`, why }
  },
}
