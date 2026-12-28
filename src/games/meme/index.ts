import type { GameModule } from '@/games/types'
import {
  engine,
  isOutdated,
  type MemeAction,
  type MemeConfig,
  type MemeState,
  type MemeView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

const meme: GameModule<MemeState, MemeAction, MemeView, MemeConfig> = {
  engine,
  defaults: (_, mode) => ({
    rounds: mode === 'local' ? 2 : 3,
    seconds: mode === 'local' ? 0 : 90,
    themed: true,
  }),
  outdated: isOutdated,
  Settings,
  Screen,
}

export default meme
