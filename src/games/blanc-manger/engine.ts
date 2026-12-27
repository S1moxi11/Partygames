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
import { BLANK } from '@/core/french'
import { pick, shuffle } from '@/core/random'
import { addScores, carryScores } from '@/core/vote'
import data from '@/data/blanc-manger.json'

export type Ambiance = 'fun' | 'melange' | 'hot'

/** Part de cartes 18+ selon l'ambiance. */
const SPICE: Record<Ambiance, number> = { fun: 0, melange: 0.35, hot: 0.7 }

const DECK = 'blanc-manger'
/** Laisse arriver les cartes jouées à la dernière seconde. */
const GRACE = 1_500

export interface CocoConfig {
  /** Points à atteindre pour gagner la partie. */
  goal: number
  /** Cartes en main. */
  hand: number
  /** Secondes pour choisir, 0 pour ne pas limiter. */
  seconds: number
  ambiance: Ambiance
  /** Glisse une réponse tirée du paquet parmi les autres. */
  luck: boolean
}

/** Une réponse. `author` vaut `null` quand c'est le Hasard qui l'a jouée. */
export interface Answer {
  author: PlayerId | null
  cards: string[]
}

/** Phrase primée, gardée pour la fin de partie. */
export interface Classic extends Answer {
  blue: string
}

export interface CocoState {
  phase: 'annonce' | 'choix' | 'lecture' | 'verdict' | 'fin'
  round: number
  config: CocoConfig
  ids: PlayerId[]
  /** Manche en cours, à partir de 0. */
  turn: number
  master: PlayerId
  /** Carte bleue : une phrase à un ou deux trous. */
  blue: string
  hands: Record<PlayerId, string[]>
  /** Cartes posées, dans l'ordre des trous. */
  played: Record<PlayerId, string[]>
  /** Joueurs qui ont déjà changé toute leur main. */
  swapped: PlayerId[]
  endsAt: number | null
  answers: Answer[]
  /** Réponses déjà retournées. */
  shown: number[]
  /** Réponse lue en ce moment, visible sur tous les téléphones. */
  focus: number | null
  winner: number | null
  /** Points de cette partie, sans ceux des précédentes. */
  points: Scores
  scores: Scores
  classics: Classic[]
}

export type CocoAction =
  /** 1 téléphone : la carte bleue est lue, les autres vont choisir. */
  | { type: 'annoncer' }
  /** Écarte une carte bleue qui ne fait rire personne, tant que nul n'a joué. */
  | { type: 'passer' }
  | { type: 'jouer'; cards: string[] }
  | { type: 'reprendre' }
  /** Une fois par partie : toute la main contre une neuve. */
  | { type: 'echanger' }
  /** Le Maître retourne une réponse, ou relit une réponse déjà retournée. */
  | { type: 'lire'; index: number }
  | { type: 'couronner'; index: number }
  | { type: 'suite' }

export interface CocoView extends BaseView {
  phase: CocoState['phase']
  round: number
  turn: number
  goal: number
  master: PlayerId
  /** Maître de la manche suivante. */
  next: PlayerId
  blue: string
  endsAt: number | null
  seconds: number
  hand: string[]
  played: string[]
  swappable: boolean
  skippable: boolean
  /** Cartes nulles : la réponse est face cachée. L'auteur n'arrive qu'au verdict. */
  answers: { cards: string[] | null; author?: PlayerId | null }[]
  focus: number | null
  winner: number | null
  points: Scores
  /** Vrai quand le verdict désigne aussi le gagnant de la partie. */
  over: boolean
  classics: Classic[]
}

type S = CocoState
type Card = (typeof data.blanches)[number]

export const holesOf = (blue: string): number => blue.split(BLANK).length - 1

/** Cartes d'un registre. Les « sages » quittent le paquet dès que le 18+ y entre. */
function cardsOf(cards: readonly Card[], hot: boolean, spicy: boolean): Card[] {
  return cards.filter(({ ambiance }) =>
    hot ? ambiance === 'hot' : ambiance === 'fun' || (ambiance === 'sage' && !spicy),
  )
}

/** Pioche des cartes qui ne sont dans aucune main. */
function deal(state: S, ctx: Ctx, count: number): string[] {
  const spice = SPICE[state.config.ambiance]
  const held = new Set(Object.values(state.hands).flat())
  const draw = (hot: boolean, wanted: number) =>
    ctx.draw(
      DECK,
      cardsOf(data.blanches, hot, spice > 0).filter(({ texte }) => !held.has(texte)),
      wanted,
      ({ texte }) => texte,
    )
  const share = Array.from({ length: count }, () => ctx.rng() < spice).filter(Boolean).length
  const hot = draw(true, share)
  // Le paquet 18+ peut manquer à une très grande table : le reste vient de l'autre.
  return shuffle(ctx.rng, [...hot, ...draw(false, count - hot.length)]).map(({ texte }) => texte)
}

function drawBlue(config: CocoConfig, ctx: Ctx): string {
  const spice = SPICE[config.ambiance]
  const pool = cardsOf(data.bleues, ctx.rng() < spice, spice > 0)
  return ctx.draw(DECK, pool, 1, ({ texte }) => texte)[0]!.texte
}

function limit({ seconds }: CocoConfig, ctx: Ctx): number | null {
  return seconds > 0 ? ctx.now + seconds * 1000 : null
}

const after = ({ ids, master }: S): PlayerId => ids[(ids.indexOf(master) + 1) % ids.length]!

/** Chacun complète sa main, puis le Maître découvre une nouvelle carte bleue. */
function open(state: S, ctx: Ctx, turn: number, master: PlayerId): S {
  const kept: S['hands'] = {}
  for (const id of state.ids) {
    const used = state.played[id] ?? []
    kept[id] = (state.hands[id] ?? []).filter((card) => !used.includes(card))
  }
  const short = (id: PlayerId) => Math.max(0, state.config.hand - kept[id]!.length)
  const total = state.ids.reduce((sum, id) => sum + short(id), 0)
  const fresh = deal({ ...state, hands: kept }, ctx, total)
  const hands: S['hands'] = {}
  for (const id of state.ids) hands[id] = [...kept[id]!, ...fresh.splice(0, short(id))]

  return {
    ...state,
    // Sur un seul téléphone, le Maître lit la carte à la table avant que l'appareil ne tourne.
    phase: ctx.mode === 'local' ? 'annonce' : 'choix',
    turn,
    master,
    blue: drawBlue(state.config, ctx),
    hands,
    played: {},
    endsAt: ctx.mode === 'online' ? limit(state.config, ctx) : null,
    answers: [],
    shown: [],
    focus: null,
    winner: null,
  }
}

/** Joueurs qui n'ont pas encore posé leur carte. */
function choosing({ ids, master, played }: S): PlayerId[] {
  return ids.filter((id) => id !== master && !played[id])
}

function closeChoice(state: S, ctx: Ctx): S {
  const answers: Answer[] = state.ids.flatMap((author) => {
    const cards = state.played[author]
    return cards ? [{ author, cards }] : []
  })
  // Personne n'a joué : la carte est perdue, le Maître suivant prend la main.
  if (answers.length === 0) return open(state, ctx, state.turn + 1, after(state))
  if (state.config.luck) answers.push({ author: null, cards: deal(state, ctx, holesOf(state.blue)) })
  return { ...state, phase: 'lecture', endsAt: null, answers: shuffle(ctx.rng, answers) }
}

function put(state: S, ctx: Ctx, id: PlayerId, cards: string[]): S {
  const next: S = { ...state, played: { ...state.played, [id]: cards } }
  if (choosing(next).length === 0) return closeChoice(next, ctx)
  // Le suivant n'a pas encore pris le téléphone.
  return ctx.mode === 'local' ? { ...next, endsAt: null } : next
}

/** Trop lent : le chrono joue à la place du retardataire. */
function putAny(state: S, ctx: Ctx, id: PlayerId): S {
  return put(state, ctx, id, shuffle(ctx.rng, state.hands[id]!).slice(0, holesOf(state.blue)))
}

function reduceChoice(state: S, action: CocoAction | CommonAction, ctx: ActionCtx): S {
  const { by } = ctx
  if (action.type === 'passer' && (ctx.host || by === state.master)) {
    const fresh = Object.keys(state.played).length === 0
    return fresh ? { ...state, blue: drawBlue(state.config, ctx) } : state
  }
  if (action.type === 'force' && ctx.host) return closeChoice(state, ctx)
  if (ctx.mode === 'local' && action.type === 'taken' && state.endsAt === null) {
    const endsAt = limit(state.config, ctx)
    return endsAt === null ? state : { ...state, endsAt }
  }
  if (by === null || by === state.master || !state.ids.includes(by)) return state

  const hand = state.hands[by]!
  switch (action.type) {
    case 'jouer': {
      const cards = [...new Set(action.cards)].filter((card) => hand.includes(card))
      if (cards.length !== holesOf(state.blue) || cards.length !== action.cards.length) return state
      return put(state, ctx, by, cards)
    }
    case 'reprendre': {
      if (!state.played[by]) return state
      const { [by]: _, ...played } = state.played
      return { ...state, played }
    }
    case 'echanger': {
      if (state.swapped.includes(by) || state.played[by]) return state
      return {
        ...state,
        swapped: [...state.swapped, by],
        hands: { ...state.hands, [by]: deal(state, ctx, state.config.hand) },
      }
    }
    default:
      return state
  }
}

function crown(state: S, index: number): S {
  const { author, cards } = state.answers[index]!
  const gained: Scores = author === null ? {} : { [author]: 1 }
  return {
    ...state,
    phase: 'verdict',
    shown: state.answers.map((_, i) => i),
    focus: index,
    winner: index,
    points: addScores(state.points, gained),
    scores: addScores(state.scores, gained),
    classics: [...state.classics, { blue: state.blue, author, cards }],
  }
}

function reduceReading(state: S, action: CocoAction | CommonAction, ctx: ActionCtx): S {
  // Le Maître a disparu : le sort tranche, sans jamais récompenser le Hasard.
  if (action.type === 'force' && ctx.host) {
    return crown(state, state.answers.indexOf(pick(ctx.rng, state.answers.filter((a) => a.author))))
  }
  const master = ctx.mode === 'local' ? ctx.host : ctx.by === state.master
  if (!master || (action.type !== 'lire' && action.type !== 'couronner')) return state
  const { index } = action
  if (!state.answers[index]) return state
  if (action.type === 'couronner') {
    return state.shown.length === state.answers.length ? crown(state, index) : state
  }
  if (state.focus === index) return state
  const shown = state.shown.includes(index) ? state.shown : [...state.shown, index]
  return { ...state, shown, focus: index }
}

const isOver = ({ points, config }: S): boolean =>
  Math.max(0, ...Object.values(points)) >= config.goal

export const engine: GameEngine<S, CocoAction, CocoView, CocoConfig> = {
  create(players, config, ctx, carry) {
    const ids = players.map(({ id }) => id)
    const blank: S = {
      phase: 'choix',
      round: carry.round,
      config,
      ids,
      turn: 0,
      master: ids[0]!,
      blue: '',
      hands: {},
      played: {},
      swapped: [],
      endsAt: null,
      answers: [],
      shown: [],
      focus: null,
      winner: null,
      points: carryScores(ids, {}),
      scores: carryScores(ids, carry.scores),
      classics: [],
    }
    // D'une partie à l'autre, ce n'est pas toujours la même personne qui commence.
    return open(blank, ctx, 0, ids[(carry.round - 1) % ids.length]!)
  },

  reduce(state, action, ctx) {
    switch (state.phase) {
      case 'annonce':
        if (!ctx.host) return state
        if (action.type === 'passer') return { ...state, blue: drawBlue(state.config, ctx) }
        return action.type === 'annoncer' || action.type === 'force'
          ? { ...state, phase: 'choix' }
          : state
      case 'choix':
        return reduceChoice(state, action, ctx)
      case 'lecture':
        return reduceReading(state, action, ctx)
      case 'verdict': {
        const next = after(state)
        const allowed = ctx.host || ctx.by === next
        if (!allowed || (action.type !== 'suite' && action.type !== 'force')) return state
        return isOver(state)
          ? { ...state, phase: 'fin' }
          : open(state, ctx, state.turn + 1, next)
      }
      case 'fin':
        return state
    }
  },

  tick(state, ctx) {
    if (state.phase !== 'choix' || state.endsAt === null) return state
    if (ctx.now < state.endsAt + GRACE) return state
    const late = ctx.mode === 'local' ? choosing(state).slice(0, 1) : choosing(state)
    return late.reduce((next, id) => putAny(next, ctx, id), state)
  },

  view(state, viewer, mode) {
    const { phase, answers, master } = state
    const plays = viewer !== null && viewer !== master && phase === 'choix'
    const played = (viewer && state.played[viewer]) || []
    const over = phase === 'verdict' || phase === 'fin' ? isOver(state) : false
    return {
      phase,
      waiting: waiting(state, mode),
      scores: state.scores,
      round: state.round,
      turn: state.turn,
      goal: state.config.goal,
      master,
      next: after(state),
      blue: state.blue,
      endsAt: state.endsAt,
      seconds: state.config.seconds,
      hand: plays ? state.hands[viewer]! : [],
      played: phase === 'choix' ? played : [],
      swappable: plays && played.length === 0 && !state.swapped.includes(viewer),
      skippable:
        phase === 'annonce' || (phase === 'choix' && Object.keys(state.played).length === 0),
      answers: answers.map(({ cards, author }, i) => ({
        cards: state.shown.includes(i) ? cards : null,
        ...(phase === 'verdict' && { author }),
      })),
      focus: state.focus,
      winner: state.winner,
      points: state.points,
      over,
      classics: phase === 'fin' ? state.classics : [],
    }
  },

  handoff(state) {
    const to = state.phase === 'choix' && choosing(state)[0]
    if (!to) return null
    return { to, key: `coco:${state.turn}:${to}`, why: 'Choisis ta réponse en secret' }
  },
}

function waiting(state: S, mode: PlayMode): PlayerId[] {
  if (state.phase === 'choix') {
    const late = choosing(state)
    return mode === 'local' ? late.slice(0, 1) : late
  }
  return state.phase === 'lecture' && mode === 'online' ? [state.master] : []
}
