import type {
  ActionCtx,
  BaseView,
  CommonAction,
  Ctx,
  GameEngine,
  PlayerId,
  Scores,
} from '@/core/engine'
import { pick, shuffle } from '@/core/random'
import { addScores, carryScores, leaders, tally, type Votes } from '@/core/vote'
import texts from '@/data/loup-garou.json'

export type Role = 'loup' | 'voyante' | 'voleur' | 'insomniaque' | 'tanneur' | 'villageois'
export type Camp = 'village' | 'loups' | 'tanneur'
export type Special = Exclude<Role, 'loup' | 'villageois'>

export interface LoupGarouConfig {
  wolves: number
  specials: Special[]
  minutes: number
  secretVote: boolean
}

interface Seat {
  id: PlayerId
  /** Carte reçue au coucher. */
  first: Role
  /** Carte au lever du jour, après le passage du voleur. */
  last: Role
}

/** Ce qu'un joueur a fait de sa nuit. */
interface Night {
  spied: PlayerId | null
  center: number[]
  stole: PlayerId | null
  asleep: boolean
}

export interface LoupGarouState {
  phase: 'nuit' | 'aube' | 'debat' | 'vote' | 'fin'
  round: number
  config: LoupGarouConfig
  seats: Seat[]
  center: Role[]
  nights: Record<PlayerId, Night>
  awake: PlayerId[]
  dreams: Record<PlayerId, string>
  dawns: Record<PlayerId, string>
  hints: string[]
  votes: Votes
  dead: PlayerId[]
  camps: Camp[]
  epilogue: string | null
  gained: Scores
  scores: Scores
  endsAt: number | null
}

export type LoupGarouAction =
  | { type: 'espionner'; target: PlayerId }
  | { type: 'centre'; index: number }
  | { type: 'voler'; target: PlayerId }
  | { type: 'dormir' }
  | { type: 'reveille' }
  | { type: 'voter-maintenant' }
  | { type: 'vote'; target: PlayerId }
  /** Vote à main levée, en 1 téléphone. */
  | { type: 'condamner'; targets: PlayerId[] }

export interface LoupGarouView extends BaseView {
  phase: LoupGarouState['phase']
  round: number
  mine: {
    role: Role
    /** Autres loups. Vide : loup solitaire. */
    pack: PlayerId[]
    spied: { id: PlayerId; role: Role } | null
    center: { index: number; role: Role }[]
    stole: { id: PlayerId; role: Role } | null
    /** Cartes du centre encore consultables. */
    peeks: number
    asleep: boolean
    dream: string
  } | null
  dawn: { text: string; role: Role | null; awake: boolean } | null
  /** Rôles distribués ou restés au centre : information publique. */
  deck: Role[]
  hints: string[]
  myVote: PlayerId | null
  secretVote: boolean
  minutes: number
  endsAt: number | null
  result: {
    seats: (Seat & { votes: number; dead: boolean })[]
    center: Role[]
    camps: Camp[]
    winners: PlayerId[]
    epilogue: string
    thief: { id: PlayerId; target: PlayerId } | null
  } | null
  gained: Scores
}

type S = LoupGarouState

export const CENTER = 3
export const POINTS: Record<Camp, number> = { village: 1, loups: 2, tanneur: 3 }

export const SPECIALS: Special[] = ['voyante', 'voleur', 'insomniaque', 'tanneur']

export function suggestedWolves(players: number): number {
  return players >= 8 ? 3 : 2
}

/** Il faut au moins une carte par rôle choisi, centre compris. */
export function maxWolves(players: number, specials: number): number {
  return Math.min(4, Math.max(1, players + CENTER - specials))
}

export function buildDeck(config: LoupGarouConfig, players: number): Role[] {
  const size = players + CENTER
  const deck: Role[] = [
    ...Array<Role>(config.wolves).fill('loup'),
    ...SPECIALS.filter((role) => config.specials.includes(role)),
  ].slice(0, size)
  return [...deck, ...Array<Role>(size - deck.length).fill('villageois')]
}

export function campOf(role: Role): Camp {
  if (role === 'loup') return 'loups'
  return role === 'tanneur' ? 'tanneur' : 'village'
}

const seatOf = (state: S, id: PlayerId | null) => state.seats.find((seat) => seat.id === id)

const wolves = (state: S) => state.seats.filter((seat) => seat.first === 'loup')

/** Nombre de cartes du centre qu'un joueur peut encore regarder. */
function peeksLeft(state: S, seat: Seat): number {
  const night = state.nights[seat.id]!
  if (seat.first === 'loup') return wolves(state).length === 1 ? 1 - night.center.length : 0
  if (seat.first === 'voyante') return night.spied ? 0 : 2 - night.center.length
  return 0
}

/**
 * Fin de la nuit. Les loups se reconnaissent, puis la voyante regarde, puis le
 * voleur échange. Seul le vol déplace des cartes : la voyante voit donc
 * toujours les cartes du coucher, et l'insomniaque celles du lever.
 */
function endNight(state: S, ctx: Ctx): S {
  const thief = state.seats.find((seat) => seat.first === 'voleur')
  const target = seatOf(state, thief ? (state.nights[thief.id]?.stole ?? null) : null)
  const seats =
    thief && target
      ? state.seats.map((seat) => {
          if (seat.id === thief.id) return { ...seat, last: target.first }
          return seat.id === target.id ? { ...seat, last: 'voleur' as Role } : seat
        })
      : state.seats
  const next: S = { ...state, seats }
  return state.config.specials.includes('insomniaque')
    ? { ...next, phase: 'aube', awake: [] }
    : startDebate(next, ctx)
}

function startDebate(state: S, ctx: Ctx): S {
  return { ...state, phase: 'debat', endsAt: ctx.now + state.config.minutes * 60_000 }
}

function startVote(state: S): S {
  return { ...state, phase: 'vote', votes: {}, endsAt: null }
}

/** Camps vainqueurs, d'après les cartes du lever du jour. */
export function winningCamps(seats: readonly Pick<Seat, 'id' | 'last'>[], dead: PlayerId[]): Camp[] {
  const fallen = seats.filter((seat) => dead.includes(seat.id)).map((seat) => seat.last)
  const wolfAlive = seats.some((seat) => seat.last === 'loup')
  const camps: Camp[] = []
  if (fallen.includes('tanneur')) camps.push('tanneur')
  if (fallen.includes('loup') || (!wolfAlive && fallen.length === 0)) camps.push('village')
  if (wolfAlive && !fallen.includes('loup') && !fallen.includes('tanneur')) camps.push('loups')
  return camps
}

function condemn(state: S, dead: PlayerId[], ctx: Ctx): S {
  const camps = winningCamps(state.seats, dead)
  const gained: Scores = {}
  for (const { id, last } of state.seats) {
    const camp = campOf(last)
    // Le tanneur ne gagne que pour lui-même, et seulement mort.
    if (camps.includes(camp) && (camp !== 'tanneur' || dead.includes(id))) gained[id] = POINTS[camp]
  }
  const story = camps[0] ?? 'personne'
  return {
    ...state,
    phase: 'fin',
    dead,
    camps,
    epilogue: pick(ctx.rng, texts.epilogues[story]),
    gained,
    scores: addScores(state.scores, gained),
  }
}

function closeVote(state: S, ctx: Ctx): S {
  const counts = tally(state.votes)
  const top = leaders(counts)
  // Une seule voix par personne au plus : le village n'a condamné personne.
  const dead = top.length > 0 && counts[top[0]!]! > 1 ? top : []
  return condemn(state, dead, ctx)
}

function nightAction(state: S, seat: Seat, action: LoupGarouAction | CommonAction, ctx: Ctx): S {
  const night = state.nights[seat.id]!
  const save = (patch: Partial<Night>): S => ({
    ...state,
    nights: { ...state.nights, [seat.id]: { ...night, ...patch } },
  })
  const other = 'target' in action && action.target !== seat.id && seatOf(state, action.target)

  switch (action.type) {
    case 'espionner':
      return seat.first === 'voyante' && other && !night.spied && night.center.length === 0
        ? save({ spied: other.id })
        : state
    case 'voler':
      return seat.first === 'voleur' && other && !night.stole ? save({ stole: other.id }) : state
    case 'centre':
      return peeksLeft(state, seat) > 0 &&
        state.center[action.index] !== undefined &&
        !night.center.includes(action.index)
        ? save({ center: [...night.center, action.index] })
        : state
    case 'dormir': {
      const next = save({ asleep: true })
      return next.seats.every(({ id }) => next.nights[id]!.asleep) ? endNight(next, ctx) : next
    }
    default:
      return state
  }
}

function reduce(state: S, action: LoupGarouAction | CommonAction, ctx: ActionCtx): S {
  const seat = seatOf(state, ctx.by)

  switch (state.phase) {
    case 'nuit':
      if (action.type === 'force' && ctx.host) return endNight(state, ctx)
      return seat && !state.nights[seat.id]!.asleep ? nightAction(state, seat, action, ctx) : state

    case 'aube': {
      if (action.type === 'force' && ctx.host) return startDebate(state, ctx)
      if (action.type !== 'reveille' || !seat || state.awake.includes(seat.id)) return state
      const next = { ...state, awake: [...state.awake, seat.id] }
      return next.awake.length === state.seats.length ? startDebate(next, ctx) : next
    }

    case 'debat':
      return action.type === 'voter-maintenant' && ctx.host ? startVote(state) : state

    case 'vote': {
      if (action.type === 'vote' && seat && action.target !== seat.id) {
        if (!seatOf(state, action.target)) return state
        const next = { ...state, votes: { ...state.votes, [seat.id]: action.target } }
        return state.seats.every(({ id }) => next.votes[id]) ? closeVote(next, ctx) : next
      }
      if (action.type === 'condamner' && ctx.host && ctx.mode === 'local') {
        return condemn(
          state,
          state.seats.map(({ id }) => id).filter((id) => action.targets.includes(id)),
          ctx,
        )
      }
      return action.type === 'force' && ctx.host ? closeVote(state, ctx) : state
    }

    case 'fin':
      return state
  }
}

function waiting(state: S): PlayerId[] {
  const ids = state.seats.map((seat) => seat.id)
  if (state.phase === 'nuit') return ids.filter((id) => !state.nights[id]!.asleep)
  if (state.phase === 'aube') return ids.filter((id) => !state.awake.includes(id))
  if (state.phase === 'vote') return ids.filter((id) => !state.votes[id])
  return []
}

export const engine: GameEngine<S, LoupGarouAction, LoupGarouView, LoupGarouConfig> = {
  create(players, config, ctx, carry) {
    const ids = players.map((player) => player.id)
    const deck = shuffle(ctx.rng, buildDeck(config, ids.length))
    const same = (item: string) => item
    const dreams = ctx.draw('loup-reves', texts.reves, ids.length, same)
    const dawns = shuffle(ctx.rng, texts.aubes)
    return {
      phase: 'nuit',
      round: carry.round,
      config,
      seats: ids.map((id, i) => ({ id, first: deck[i]!, last: deck[i]! })),
      center: deck.slice(ids.length),
      nights: Object.fromEntries(
        ids.map((id) => [id, { spied: null, center: [], stole: null, asleep: false }]),
      ),
      awake: [],
      dreams: Object.fromEntries(ids.map((id, i) => [id, dreams[i % dreams.length]!])),
      dawns: Object.fromEntries(ids.map((id, i) => [id, dawns[i % dawns.length]!])),
      hints: ctx.draw('loup-relances', texts.relances, 12, same),
      votes: {},
      dead: [],
      camps: [],
      epilogue: null,
      gained: {},
      scores: carryScores(ids, carry.scores),
      endsAt: null,
    }
  },

  reduce,

  tick(state, ctx) {
    return state.phase === 'debat' && state.endsAt !== null && ctx.now >= state.endsAt
      ? startVote(state)
      : state
  },

  view(state, viewer) {
    const seat = seatOf(state, viewer)
    const night = seat && state.nights[seat.id]
    const roleOf = (id: PlayerId) => seatOf(state, id)!.first
    const thief = state.seats.find((item) => item.first === 'voleur')
    const stolen = thief && state.nights[thief.id]!.stole
    const counts = tally(state.votes)
    return {
      phase: state.phase,
      waiting: waiting(state),
      scores: state.scores,
      round: state.round,
      mine:
        seat && night && state.phase === 'nuit'
          ? {
              role: seat.first,
              pack:
                seat.first === 'loup'
                  ? wolves(state)
                      .map(({ id }) => id)
                      .filter((id) => id !== seat.id)
                  : [],
              spied: night.spied ? { id: night.spied, role: roleOf(night.spied) } : null,
              center: night.center.map((index) => ({ index, role: state.center[index]! })),
              stole: night.stole ? { id: night.stole, role: roleOf(night.stole) } : null,
              peeks: peeksLeft(state, seat),
              asleep: night.asleep,
              dream: state.dreams[seat.id]!,
            }
          : null,
      dawn:
        seat && state.phase === 'aube'
          ? {
              text: state.dawns[seat.id]!,
              role: seat.first === 'insomniaque' ? seat.last : null,
              awake: state.awake.includes(seat.id),
            }
          : null,
      deck: buildDeck(state.config, state.seats.length),
      hints: state.phase === 'debat' ? state.hints : [],
      myVote: viewer ? (state.votes[viewer] ?? null) : null,
      secretVote: state.config.secretVote,
      minutes: state.config.minutes,
      endsAt: state.endsAt,
      result:
        state.phase === 'fin'
          ? {
              seats: state.seats.map((item) => ({
                ...item,
                votes: counts[item.id] ?? 0,
                dead: state.dead.includes(item.id),
              })),
              center: state.center,
              camps: state.camps,
              winners: Object.keys(state.gained),
              epilogue: state.epilogue ?? '',
              thief: thief && stolen ? { id: thief.id, target: stolen } : null,
            }
          : null,
      gained: state.gained,
    }
  },

  handoff(state) {
    const to = waiting(state)[0]
    if (!to) return null
    if (state.phase === 'nuit') return { to, key: `nuit:${to}`, why: 'Découvre ta carte' }
    if (state.phase === 'aube') return { to, key: `aube:${to}`, why: 'Ouvre un œil' }
    return state.config.secretVote ? { to, key: `vote:${to}`, why: 'Vote en secret' } : null
  },
}
