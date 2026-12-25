import type { GameModule } from '@/games/types'
import {
  engine,
  type TimesUpAction,
  type TimesUpConfig,
  type TimesUpState,
  type TimesUpView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'
import { dealTeams, settleTeams } from './teams'

const timesUp: GameModule<TimesUpState, TimesUpAction, TimesUpView, TimesUpConfig> = {
  engine,
  defaults: (players) => ({
    seconds: 45,
    cards: 30,
    themes: [],
    teams: dealTeams(
      players.map((player) => player.id),
      2,
    ),
  }),
  adapt: (config, players) => ({ ...config, teams: settleTeams(config.teams, players) }),
  problem: (config, players) =>
    players.length > 0 && config.teams.some((team) => team.players.length < 2)
      ? 'Il faut au moins deux personnes par équipe'
      : null,
  Settings,
  Screen,
}

export default timesUp
