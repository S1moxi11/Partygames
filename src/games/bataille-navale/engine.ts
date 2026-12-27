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
import { pick, shuffle } from '@/core/random'
import { addScores, carryScores } from '@/core/vote'
import { cellsOf, isFleet, radarZone, randomFleet, type Ship } from './geometry'

export const FLEETS = {
  legere: [3, 2, 2],
  normale: [4, 3, 2],
  grande: [5, 4, 3, 2],
} as const

export type FleetName = keyof typeof FLEETS

export const SIZES = [8, 10, 12, 14] as const

export const POINTS = { touche: 1, coule: 2, survie: 5 } as const

/** « Touché, on rejoue » : pas plus de tirs que cela dans un même tour. */
export const CHAIN_MAX = 3

/**
 * La tempête : à partir d'un certain tour, des éclairs frappent au hasard, de
 * plus en plus nombreux. Sans elle, il faudrait fouiller presque toute la mer
 * pour débusquer le dernier torpilleur.
 */
const STORMS = {
  tour: [
    { from: 26, bolts: 1 },
    { from: 38, bolts: 3 },
    { from: 50, bolts: 6 },
  ],
  salve: [
    { from: 10, bolts: 2 },
    { from: 15, bolts: 5 },
    { from: 20, bolts: 9 },
  ],
  /** Trois tirs par personne et un téléphone à passer : les tours sont plus longs. */
  duel: [
    { from: 11, bolts: 2 },
    { from: 16, bolts: 5 },
  ],
} as const

export interface NavalConfig {
  /** 1 téléphone, à partir de trois : duels à élimination directe, ou tous dans la même mer. */
  format: 'tournoi' | 'arene'
  /** Chacun son tour, ou une salve : tout le monde tire en même temps. */
  tempo: 'tour' | 'salve'
  /** Tirs par tour. « rejoue » : un de plus à chaque bateau touché. */
  volley: 'un' | 'rejoue' | 'trois'
  fleet: FleetName
  /** Côté de la grille, 0 pour l'adapter au nombre de joueurs. */
  size: number
  radar: boolean
  /** Des éclairs s'en mêlent quand la partie s'éternise. */
  storm: boolean
  /** Secondes pour tirer, 0 pour ne pas limiter. */
  seconds: number
  goal: 'survie' | 'points'
}

export interface Hit {
  player: PlayerId
  ship: number
  sunk: boolean
}

export interface Shot {
  cell: number
  /** `null` : un éclair de la tempête. */
  by: PlayerId | null
  /** Tour ou salve où il est parti. */
  n: number
  hits: Hit[]
}

interface Aim {
  cell: number
  radar: boolean
}

export interface Tally {
  shots: number
  /** Tirs qui ont touché au moins un adversaire. */
  hits: number
  sunk: number
}

export interface NavalState {
  phase: 'placement' | 'tir' | 'visee' | 'bilan' | 'duel' | 'fin'
  round: number
  config: NavalConfig
  ids: PlayerId[]
  /** Joueurs qui s'affrontent en ce moment, dans l'ordre des tirs. */
  crew: PlayerId[]
  size: number
  fleets: Record<PlayerId, Ship[]>
  ready: PlayerId[]
  shots: Shot[]
  n: number
  turn: { by: PlayerId; left: number; fired: number } | null
  /** Tirs verrouillés, en attendant le reste de la salve. */
  aims: Record<PlayerId, Aim>
  radars: Record<PlayerId, { cell: number; count: number }>
  /** Joueurs éliminés, par groupes : les premiers coulés d'abord. */
  fallen: PlayerId[][]
  /** Tournoi : duel en cours, puis joueurs qui attendent leur tour. */
  duel: { index: number; total: number } | null
  queue: PlayerId[]
  endsAt: number | null
  tally: Record<PlayerId, Tally>
  winners: PlayerId[]
  gained: Scores
  scores: Scores
}

export type NavalAction =
  | { type: 'placer'; ships: Ship[]; ready: boolean }
  | { type: 'tirer'; cell: number }
  | { type: 'radar'; cell: number }
  | { type: 'suite' }

export interface CrewView {
  id: PlayerId
  /** Bateaux encore à flot, dans l'ordre de `lengths`. */
  ships: boolean[]
  out: boolean
  radar: boolean
  points: number
}

export interface ShotView {
  cell: number
  by: PlayerId | null
  /** Longueur du bateau coulé, 0 s'il flotte encore. */
  hits: { player: PlayerId; sunk: number }[]
}

export interface Wreck extends Ship {
  player: PlayerId
}

export interface NavalView extends BaseView {
  phase: NavalState['phase']
  round: number
  size: number
  lengths: readonly number[]
  tempo: NavalConfig['tempo']
  goal: NavalConfig['goal']
  crew: CrewView[]
  /** Cases déjà frappées, et les joueurs qui y ont été touchés. */
  marks: Record<number, PlayerId[]>
  /** Derniers tirs : ceux du tour en cours, sinon ceux du précédent. */
  last: ShotView[]
  /** Tour ou salve d'où viennent ces derniers tirs. */
  lastN: number
  /** Éclairs qui tombent à chaque tour, 0 par temps calme. */
  bolts: number
  wrecks: Wreck[]
  mine: { ships: Ship[]; ready: boolean; out: boolean } | null
  /** Toutes les flottes : pour les éliminés, puis pour tout le monde à la fin. */
  fleets: Record<PlayerId, Ship[]> | null
  n: number
  shooter: PlayerId | null
  left: number
  myAim: Aim | null
  radar: { cell: number; count: number } | null
  canRadar: boolean
  endsAt: number | null
  seconds: number
  duel: { index: number; total: number; winner: PlayerId | null; next: PlayerId[] } | null
  winners: PlayerId[]
  /** Classement par groupes d'ex æquo. */
  ranking: PlayerId[][]
  tally: Record<PlayerId, Tally>
  gained: Scores
}

type S = NavalState

/**
 * Part de la mer que les flottes peuvent occuper avant d'agrandir la grille. Une
 * mer serrée fait de grandes cases, des doubles touches et des parties courtes.
 */
const DENSITY = 0.55
/** Laisse arriver le tir envoyé à la dernière seconde. */
const GRACE = 1_200

export function gridSize(config: NavalConfig, players: number): number {
  if (config.size > 0) return config.size
  const cells = players * FLEETS[config.fleet].reduce((sum, len) => sum + len, 0)
  return SIZES.find((size) => cells <= size * size * DENSITY) ?? SIZES.at(-1)!
}

const lengthsOf = (state: S) => FLEETS[state.config.fleet]
const firedCells = (state: S) => new Set(state.shots.map(({ cell }) => cell))
const isSunk = (ship: Ship, fired: ReadonlySet<number>, size: number) =>
  cellsOf(ship, size).every((cell) => fired.has(cell))

function afloat(state: S): PlayerId[] {
  const out = new Set(state.fallen.flat())
  return state.crew.filter((id) => !out.has(id))
}

const isOver = (state: S) => afloat(state).length <= 1

// ─── Déroulement ─────────────────────────────────────────────────────────

function enterSea(state: S, ctx: Ctx, crew: PlayerId[]): S {
  const size = gridSize(state.config, crew.length)
  return {
    ...state,
    phase: 'placement',
    crew,
    size,
    // Chacun part d'une flotte valable : il n'a plus qu'à la déplacer, ou à valider.
    fleets: Object.fromEntries(
      crew.map((id) => [id, randomFleet(ctx.rng, lengthsOf(state), size)]),
    ),
    ready: [],
    shots: [],
    n: 0,
    turn: null,
    aims: {},
    radars: {},
    endsAt: null,
  }
}

/** En 1 téléphone, le chrono attend que le tireur ait l'appareil en main. */
function deadline({ config }: S, ctx: Ctx): number | null {
  return config.seconds > 0 && ctx.mode === 'online' ? ctx.now + config.seconds * 1000 : null
}

function startTurn(state: S, ctx: Ctx, by: PlayerId): S {
  const left = state.config.volley === 'trois' ? 3 : 1
  return {
    ...state,
    phase: 'tir',
    n: state.n + 1,
    turn: { by, left, fired: 0 },
    endsAt: deadline(state, ctx),
  }
}

function startSalvo(state: S, ctx: Ctx): S {
  return {
    ...state,
    phase: 'visee',
    n: state.n + 1,
    turn: null,
    aims: {},
    endsAt: deadline(state, ctx),
  }
}

function openFire(state: S, ctx: Ctx): S {
  return state.config.tempo === 'salve'
    ? startSalvo(state, ctx)
    : startTurn(state, ctx, state.crew[0]!)
}

/** Montre le résultat, puis enchaîne tout seul quand chacun a son écran. */
function show(state: S, ctx: Ctx, ms: number): S {
  return { ...state, phase: 'bilan', endsAt: ctx.mode === 'online' ? ctx.now + ms : null }
}

function proceed(state: S, ctx: Ctx): S {
  if (isOver(state)) return endBattle(state)
  const { crew, turn } = state
  if (!turn) return startSalvo(state, ctx)
  const alive = afloat(state)
  const from = crew.indexOf(turn.by) + 1
  const next = [...crew.slice(from), ...crew.slice(0, from)].find((id) => alive.includes(id))
  return startTurn(state, ctx, next!)
}

function endBattle(state: S): S {
  let survivors = afloat(state)
  let { fallen } = state
  if (survivors.length === 0) {
    // Coulés par le même obus ou la même salve : le meilleur tireur du lot l'emporte.
    const last = fallen.at(-1)!
    const best = Math.max(...last.map((id) => state.gained[id] ?? 0))
    survivors = last.filter((id) => (state.gained[id] ?? 0) === best)
    // Un duel veut un seul vainqueur : celui qui a osé tirer.
    if (state.duel && survivors.length > 1) survivors = [state.turn!.by]
    fallen = [...fallen.slice(0, -1), last.filter((id) => !survivors.includes(id))]
  }
  const gained = addScores(
    state.gained,
    Object.fromEntries(survivors.map((id) => [id, POINTS.survie])),
  )
  const next: S = { ...state, fallen, gained, turn: null, aims: {}, endsAt: null }
  if (state.duel) {
    // Le vainqueur retourne au bout de la file, jusqu'à s'y retrouver seul.
    const queue = [...state.queue, survivors[0]!]
    if (queue.length > 1) return { ...next, phase: 'duel', queue }
  }
  const best = Math.max(...state.ids.map((id) => gained[id] ?? 0))
  const byPoints = state.config.goal === 'points' && !state.duel
  return {
    ...next,
    phase: 'fin',
    queue: [],
    winners: byPoints ? state.ids.filter((id) => (gained[id] ?? 0) === best) : survivors,
    scores: addScores(state.scores, gained),
  }
}

function nextDuel(state: S, ctx: Ctx): S {
  const [first, second, ...queue] = state.queue
  return enterSea(
    { ...state, queue, duel: { ...state.duel!, index: state.duel!.index + 1 } },
    ctx,
    [first!, second!],
  )
}

// ─── Tirs ────────────────────────────────────────────────────────────────

/** Fait tomber les obus. Chacun touche tout ce qui flotte sur sa case, même chez le tireur. */
function strike(state: S, volley: readonly { by: PlayerId | null; cell: number }[]): S {
  const { size, fleets, n } = state
  const alive = afloat(state)
  const fired = firedCells(state)
  for (const { cell } of volley) fired.add(cell)

  const shots = volley.map(({ by, cell }): Shot => {
    const hits = alive.flatMap((player) => {
      const ship = fleets[player]!.findIndex((item) => cellsOf(item, size).includes(cell))
      return ship < 0 ? [] : [{ player, ship, sunk: isSunk(fleets[player]![ship]!, fired, size) }]
    })
    return { by, cell, n, hits }
  })

  const tally = { ...state.tally }
  const gained = { ...state.gained }
  for (const { by, hits } of shots) {
    if (by === null) continue
    // Couler sa propre flotte ne rapporte rien.
    const good = hits.filter((hit) => hit.player !== by)
    const sunk = good.filter((hit) => hit.sunk).length
    const before = tally[by]!
    tally[by] = {
      shots: before.shots + 1,
      hits: before.hits + (good.length > 0 ? 1 : 0),
      sunk: before.sunk + sunk,
    }
    gained[by] = (gained[by] ?? 0) + good.length * POINTS.touche + sunk * POINTS.coule
  }

  const out = alive.filter((id) => fleets[id]!.every((ship) => isSunk(ship, fired, size)))
  return {
    ...state,
    shots: [...state.shots, ...shots],
    fallen: out.length > 0 ? [...state.fallen, out] : state.fallen,
    tally,
    gained,
  }
}

function boltsAt(state: S, mode: PlayMode): number {
  if (!state.config.storm) return 0
  const stages = STORMS[mode === 'local' ? 'duel' : state.config.tempo]
  return stages.filter(({ from }) => state.n >= from).at(-1)?.bolts ?? 0
}

/** Fin de tour : la tempête frappe quelques cases encore vierges, au bénéfice de personne. */
function thunder(state: S, ctx: Ctx): S {
  const bolts = isOver(state) ? 0 : boltsAt(state, ctx.mode)
  if (bolts === 0) return state
  const cells = shuffle(ctx.rng, openCells(state)).slice(0, bolts)
  return strike(
    state,
    cells.map((cell) => ({ by: null, cell })),
  )
}

/** Compte les cases adverses encore intactes autour de la mire. */
function scan(state: S, by: PlayerId, cell: number): S {
  const fired = firedCells(state)
  const enemies = new Set(
    afloat(state)
      .filter((id) => id !== by)
      .flatMap((id) => state.fleets[id]!.flatMap((ship) => cellsOf(ship, state.size))),
  )
  const count = radarZone(cell, state.size).filter(
    (item) => enemies.has(item) && !fired.has(item),
  ).length
  return { ...state, radars: { ...state.radars, [by]: { cell, count } } }
}

const canScan = (state: S, id: PlayerId) => state.config.radar && !state.radars[id]

const isCell = (state: S, cell: unknown): cell is number =>
  Number.isInteger(cell) && (cell as number) >= 0 && (cell as number) < state.size ** 2

const isTarget = (state: S, cell: unknown): cell is number =>
  isCell(state, cell) && !firedCells(state).has(cell)

function openCells(state: S): number[] {
  const fired = firedCells(state)
  return Array.from({ length: state.size ** 2 }, (_, cell) => cell).filter((cell) => !fired.has(cell))
}

/** Case tirée au sort pour un joueur absent ou trop lent, en évitant ses propres bateaux. */
function randomTarget(state: S, ctx: Ctx, by: PlayerId): number {
  const open = openCells(state)
  const own = new Set(state.fleets[by]!.flatMap((ship) => cellsOf(ship, state.size)))
  const safe = open.filter((cell) => !own.has(cell))
  return pick(ctx.rng, safe.length > 0 ? safe : open)
}

/** Un tir, ou un coup de radar, pris sur le tour en cours. */
function spend(state: S, ctx: Ctx, after: S, again: boolean): S {
  const turn = state.turn!
  const fired = turn.fired + 1
  const bonus = again && state.config.volley === 'rejoue' && fired < CHAIN_MAX ? 1 : 0
  const left = turn.left - 1 + bonus
  const next: S = { ...after, turn: { ...turn, left, fired } }
  if (left > 0 && !isOver(after) && afloat(after).includes(turn.by)) {
    const endsAt = state.endsAt === null ? null : ctx.now + state.config.seconds * 1000
    return { ...next, endsAt }
  }
  const settled = thunder(next, ctx)
  // Le tir décisif reste à l'écran un instant. Sur un seul téléphone, le tireur
  // lit toujours son résultat avant de passer l'appareil.
  const linger = ctx.mode === 'local' || isOver(settled)
  return linger ? show(settled, ctx, 2_800) : proceed(settled, ctx)
}

function fire(state: S, ctx: Ctx, cell: number): S {
  const { by } = state.turn!
  const after = strike(state, [{ by, cell }])
  const hit = after.tally[by]!.hits > state.tally[by]!.hits
  return spend(state, ctx, after, hit)
}

function closeSalvo(state: S, ctx: Ctx): S {
  const alive = afloat(state)
  const aims = alive.map((by): Aim & { by: PlayerId } => ({
    by,
    ...(state.aims[by] ?? { cell: randomTarget(state, ctx, by), radar: false }),
  }))
  const after = aims
    .filter(({ radar }) => radar)
    .reduce(
      (current, { by, cell }) => scan(current, by, cell),
      strike(
        state,
        aims.filter(({ radar }) => !radar),
      ),
    )
  const settled = thunder({ ...after, aims: {} }, ctx)
  return show(settled, ctx, 2_600 + 400 * (settled.shots.length - state.shots.length))
}

function lock(state: S, ctx: Ctx, by: PlayerId, aim: Aim): S {
  const next = { ...state, aims: { ...state.aims, [by]: aim } }
  return afloat(state).every((id) => next.aims[id]) ? closeSalvo(next, ctx) : next
}

// ─── Actions ─────────────────────────────────────────────────────────────

function cleanShips(ships: unknown): Ship[] {
  if (!Array.isArray(ships)) return []
  return ships.map((ship: Partial<Ship> | null) => ({
    at: Number(ship?.at),
    len: Number(ship?.len),
    down: ship?.down === true,
  }))
}

function reduce(state: S, action: NavalAction | CommonAction, ctx: ActionCtx): S {
  const { by } = ctx

  switch (state.phase) {
    case 'placement': {
      if (action.type === 'force' && ctx.host) return openFire(state, ctx)
      if (action.type !== 'placer' || by === null || !state.crew.includes(by)) return state
      const ships = cleanShips(action.ships)
      if (!isFleet(ships, lengthsOf(state), state.size)) return state
      const others = state.ready.filter((id) => id !== by)
      const next: S = {
        ...state,
        fleets: { ...state.fleets, [by]: ships },
        ready: action.ready ? [...others, by] : others,
      }
      return next.ready.length === state.crew.length ? openFire(next, ctx) : next
    }

    case 'tir': {
      const { by: shooter } = state.turn!
      if (action.type === 'force' && ctx.host) {
        return fire(state, ctx, randomTarget(state, ctx, shooter))
      }
      if (by !== shooter) return state
      if (action.type === 'taken' && state.config.seconds > 0 && state.endsAt === null) {
        return { ...state, endsAt: ctx.now + state.config.seconds * 1000 }
      }
      if (action.type === 'tirer' && isTarget(state, action.cell)) {
        return fire(state, ctx, action.cell)
      }
      if (action.type === 'radar' && isCell(state, action.cell) && canScan(state, by)) {
        return spend(state, ctx, scan(state, by, action.cell), false)
      }
      return state
    }

    case 'visee': {
      if (action.type === 'force' && ctx.host) return closeSalvo(state, ctx)
      if (by === null || !afloat(state).includes(by)) return state
      if (action.type === 'tirer' && isTarget(state, action.cell)) {
        return lock(state, ctx, by, { cell: action.cell, radar: false })
      }
      if (action.type === 'radar' && isCell(state, action.cell) && canScan(state, by)) {
        return lock(state, ctx, by, { cell: action.cell, radar: true })
      }
      return state
    }

    case 'bilan':
      return (action.type === 'suite' || action.type === 'force') && ctx.host
        ? proceed(state, ctx)
        : state

    case 'duel':
      return action.type === 'suite' && ctx.host ? nextDuel(state, ctx) : state

    case 'fin':
      return state
  }
}

function waiting(state: S): PlayerId[] {
  switch (state.phase) {
    case 'placement':
      return state.crew.filter((id) => !state.ready.includes(id))
    case 'tir':
      return [state.turn!.by]
    case 'visee':
      return afloat(state).filter((id) => !state.aims[id])
    default:
      return []
  }
}

function ranking(state: S): PlayerId[][] {
  if (state.phase !== 'fin') return []
  if (state.config.goal === 'points' && !state.duel) {
    const points = (id: PlayerId) => state.gained[id] ?? 0
    const totals = [...new Set(state.ids.map(points))].sort((a, b) => b - a)
    return totals.map((total) => state.ids.filter((id) => points(id) === total))
  }
  return [state.winners, ...[...state.fallen].reverse()].filter((group) => group.length > 0)
}

export const engine: GameEngine<S, NavalAction, NavalView, NavalConfig> = {
  create(players, config, ctx, carry) {
    const ids = players.map((player) => player.id)
    const order = shuffle(ctx.rng, ids)
    const local = ctx.mode === 'local'
    const cup = local && config.format === 'tournoi' && ids.length > 2
    const blank: S = {
      phase: 'placement',
      round: carry.round,
      // Une salve demande un écran par personne.
      config: { ...config, tempo: local ? 'tour' : config.tempo },
      ids,
      crew: [],
      size: 0,
      fleets: {},
      ready: [],
      shots: [],
      n: 0,
      turn: null,
      aims: {},
      radars: {},
      fallen: [],
      duel: cup ? { index: 1, total: ids.length - 1 } : null,
      queue: cup ? order.slice(2) : [],
      endsAt: null,
      tally: Object.fromEntries(ids.map((id) => [id, { shots: 0, hits: 0, sunk: 0 }])),
      winners: [],
      gained: {},
      scores: carryScores(ids, carry.scores),
    }
    return enterSea(blank, ctx, cup ? order.slice(0, 2) : order)
  },

  reduce,

  tick(state, ctx) {
    if (state.endsAt === null) return state
    if (state.phase === 'bilan') return ctx.now < state.endsAt ? state : proceed(state, ctx)
    if (ctx.now < state.endsAt + GRACE) return state
    if (state.phase === 'visee') return closeSalvo(state, ctx)
    if (state.phase === 'tir') return fire(state, ctx, randomTarget(state, ctx, state.turn!.by))
    return state
  },

  view(state, viewer, mode) {
    const { size, fleets, config, phase } = state
    const lastN = state.shots.at(-1)?.n ?? 0
    const fired = firedCells(state)
    const alive = afloat(state)
    const playing = viewer !== null && state.crew.includes(viewer)
    const out = playing && !alive.includes(viewer)
    const over = phase === 'fin' || phase === 'duel'
    return {
      phase,
      waiting: waiting(state),
      scores: state.scores,
      round: state.round,
      size,
      lengths: lengthsOf(state),
      tempo: config.tempo,
      goal: config.goal,
      crew: state.crew.map((id) => ({
        id,
        ships: fleets[id]!.map((ship) => !isSunk(ship, fired, size)),
        out: !alive.includes(id),
        radar: canScan(state, id),
        points: state.gained[id] ?? 0,
      })),
      marks: Object.fromEntries(
        state.shots.map(({ cell, hits }) => [cell, hits.map(({ player }) => player)]),
      ),
      // La longueur d'un bateau ne se découvre qu'une fois qu'il a coulé.
      last: state.shots
        .filter(({ n }) => n === lastN)
        .map(({ cell, by, hits }) => ({
          cell,
          by,
          hits: hits.map(({ player, ship, sunk }) => ({
            player,
            sunk: sunk ? fleets[player]![ship]!.len : 0,
          })),
        })),
      lastN,
      bolts: boltsAt(state, mode),
      wrecks: state.crew.flatMap((player) =>
        fleets[player]!.filter((ship) => isSunk(ship, fired, size)).map((ship) => ({
          ...ship,
          player,
        })),
      ),
      mine: playing ? { ships: fleets[viewer]!, ready: state.ready.includes(viewer), out } : null,
      fleets: out || over ? fleets : null,
      n: state.n,
      shooter: state.turn?.by ?? null,
      left: state.turn?.left ?? 0,
      myAim: (viewer && state.aims[viewer]) || null,
      radar: (viewer && state.radars[viewer]) || null,
      canRadar: playing && !out && canScan(state, viewer),
      endsAt: state.endsAt,
      seconds: config.seconds,
      duel: state.duel && {
        ...state.duel,
        winner: phase === 'duel' ? state.queue.at(-1)! : null,
        next: state.queue.slice(0, 2),
      },
      winners: state.winners,
      ranking: ranking(state),
      tally: phase === 'fin' ? state.tally : {},
      gained: state.gained,
    }
  },

  handoff(state) {
    const duel = state.duel?.index ?? 0
    if (state.phase === 'placement') {
      const to = waiting(state)[0]
      return to ? { to, key: `pose:${duel}:${to}`, why: 'Place ta flotte en secret' } : null
    }
    if (state.turn && (state.phase === 'tir' || state.phase === 'bilan')) {
      return { to: state.turn.by, key: `tir:${duel}:${state.n}`, why: 'À toi de tirer' }
    }
    return null
  },
}
