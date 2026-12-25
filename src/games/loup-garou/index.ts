import type { GameModule } from '@/games/types'
import {
  engine,
  maxWolves,
  suggestedWolves,
  type LoupGarouAction,
  type LoupGarouConfig,
  type LoupGarouState,
  type LoupGarouView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

export interface Config extends LoupGarouConfig {
  /** Taille du village pour laquelle les loups ont été choisis. */
  players: number
}

const loupGarou: GameModule<LoupGarouState, LoupGarouAction, LoupGarouView, Config> = {
  engine,
  defaults: (players, mode) => ({
    wolves: suggestedWolves(players.length),
    players: players.length,
    specials: ['voyante', 'voleur', 'insomniaque'],
    minutes: players.length > 6 ? 5 : 4,
    secretVote: mode === 'online',
  }),
  adapt(config, players) {
    const count = players.length
    const wolves = config.players === count ? config.wolves : suggestedWolves(count)
    const limit = maxWolves(count, config.specials.length)
    return { ...config, players: count, wolves: Math.min(limit, Math.max(1, wolves)) }
  },
  Settings,
  Screen,
}

export default loupGarou
