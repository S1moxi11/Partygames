import type { GameModule } from '@/games/types'
import { engine, type CocoAction, type CocoConfig, type CocoState, type CocoView } from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

const blancManger: GameModule<CocoState, CocoAction, CocoView, CocoConfig> = {
  engine,
  defaults: (players, mode) => ({
    goal: mode === 'local' ? 3 : 5,
    hand: 7,
    seconds: mode === 'local' ? 0 : 90,
    ambiance: 'fun',
    // À trois ou quatre, une réponse de plus rend le choix plus drôle et les auteurs plus discrets.
    luck: players.length <= 4,
  }),
  Settings,
  Screen,
}

export default blancManger
