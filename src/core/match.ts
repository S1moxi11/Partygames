import type { AnyModule, GameId } from '@/games/types'
import { drawCards, type DeckMemory } from './deck'
import type {
  ActionCtx,
  BaseView,
  Carry,
  Ctx,
  Handoff,
  PlayMode,
  Player,
  PlayerId,
  Scores,
} from './engine'
import type { Rng } from './random'

/** Manche en cours, entièrement sérialisable : elle survit à un rechargement. */
export interface MatchData {
  game: GameId
  /** Numéro de manche : écarte les actions arrivées trop tard. */
  n: number
  mode: PlayMode
  players: Player[]
  config: unknown
  state: { scores: Scores }
}

export interface Services {
  memory: DeckMemory
  rng?: Rng
  clock?: () => number
}

/** Fait tourner un moteur, sur un téléphone unique comme chez l'hôte. */
export class Match {
  readonly module: AnyModule
  private services: Services
  data: MatchData

  constructor(module: AnyModule, services: Services, data: MatchData) {
    this.module = module
    this.services = services
    this.data = data
  }

  static start(
    module: AnyModule,
    services: Services,
    setup: Omit<MatchData, 'state'>,
    carry: Carry = { scores: {}, round: 1 },
  ): Match {
    const match = new Match(module, services, { ...setup, state: { scores: {} } })
    const state = module.engine.create(setup.players, setup.config, match.ctx(), carry)
    match.data = { ...match.data, state }
    return match
  }

  private ctx(): Ctx {
    const { memory, rng = Math.random, clock = Date.now } = this.services
    return {
      now: clock(),
      rng,
      mode: this.data.mode,
      draw: (deck, items, count, keyOf) => drawCards(memory, rng, deck, items, count, keyOf),
    }
  }

  private commit(state: MatchData['state']): boolean {
    if (state === this.data.state) return false
    this.data = { ...this.data, state }
    return true
  }

  get scores(): Scores {
    return this.data.state.scores
  }

  /** Renvoie `true` si l'état a changé. Une action malformée est ignorée. */
  dispatch(action: unknown, by: PlayerId | null, host: boolean): boolean {
    if (typeof action !== 'object' || action === null) return false
    const ctx: ActionCtx = { ...this.ctx(), by, host }
    try {
      return this.commit(this.module.engine.reduce(this.data.state, action, ctx))
    } catch (error) {
      console.warn('Action ignorée', action, error)
      return false
    }
  }

  tick(): boolean {
    const { tick } = this.module.engine
    if (!tick) return false
    return this.commit(tick(this.data.state, this.ctx()))
  }

  view(viewer: PlayerId | null): BaseView {
    const known = viewer !== null && this.data.players.some((player) => player.id === viewer)
    return this.module.engine.view(this.data.state, known ? viewer : null, this.data.mode)
  }

  handoff(): Handoff | null {
    if (this.data.mode !== 'local') return null
    return this.module.engine.handoff?.(this.data.state) ?? null
  }
}
