import { memoryDeck } from '@/core/deck'
import type { BaseView, GameEngine, PlayMode, Player, PlayerId, Scores } from '@/core/engine'
import { Match } from '@/core/match'
import { COLORS } from '@/core/players'
import { seeded, type Rng } from '@/core/random'

export function makePlayers(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `j${i + 1}`,
    name: `Joueur ${i + 1}`,
    avatar: '🦊',
    color: COLORS[i % COLORS.length]!,
  }))
}

/** Banc d'essai : une partie, une horloge que l'on avance et un hasard reproductible. */
export class Bench<S extends { scores: Scores }, A, V extends BaseView, C> {
  readonly match: Match
  readonly rng: Rng
  private clock = 1_000_000

  constructor(
    engine: GameEngine<S, A, V, C>,
    options: { players: Player[]; config: C; mode?: PlayMode; seed?: number },
  ) {
    const { players, config, mode = 'online', seed = 1 } = options
    this.rng = seeded(seed)
    this.match = Match.start(
      { engine, defaults: () => config, Settings: () => null, Screen: () => null },
      { memory: memoryDeck(), rng: this.rng, clock: () => this.clock },
      { game: 'undercover', n: 1, mode, players, config },
    )
  }

  get now(): number {
    return this.clock
  }

  get state(): S {
    return this.match.data.state as unknown as S
  }

  /** Vue sérialisée, comme elle voyage sur le réseau. */
  view(viewer: PlayerId | null = null): V {
    return JSON.parse(JSON.stringify(this.match.view(viewer))) as V
  }

  act(by: PlayerId | null, action: A | { type: 'force' } | { type: 'taken' }, host = false): boolean {
    return this.match.dispatch(action, by, host || by === null)
  }

  host(action: A | { type: 'force' }): boolean {
    return this.match.dispatch(action, this.match.data.players[0]!.id, true)
  }

  wait(ms: number): boolean {
    this.clock += ms
    return this.match.tick()
  }
}
