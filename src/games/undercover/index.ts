import type { GameModule } from '@/games/types'
import {
  engine,
  maxIntruders,
  suggestedRoles,
  type UndercoverAction,
  type UndercoverConfig,
  type UndercoverState,
  type UndercoverView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

export interface Config extends UndercoverConfig {
  /** Taille du groupe pour laquelle les rôles ont été choisis. */
  players: number
}

const undercover: GameModule<UndercoverState, UndercoverAction, UndercoverView, Config> = {
  engine,
  defaults: (players) => ({
    ...suggestedRoles(players.length),
    players: players.length,
    whiteNeverFirst: true,
    secretVote: false,
    debate: 0,
    themes: [],
  }),
  adapt(config, players) {
    const count = players.length
    const { undercovers, whites } = config
    const fits =
      config.players === count &&
      undercovers + whites >= 1 &&
      undercovers + whites <= maxIntruders(count)
    // Le groupe a changé : on revient à la répartition conseillée.
    return fits ? config : { ...config, ...suggestedRoles(count), players: count }
  },
  Settings,
  Screen,
}

export default undercover
