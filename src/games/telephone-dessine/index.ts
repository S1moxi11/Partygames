import type { GameModule } from '@/games/types'
import {
  engine,
  type TelephoneAction,
  type TelephoneConfig,
  type TelephoneState,
  type TelephoneView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

const telephone: GameModule<TelephoneState, TelephoneAction, TelephoneView, TelephoneConfig> = {
  engine,
  defaults: () => ({ start: 'ecrire', write: 60, draw: 90, ambiance: 'fun' }),
  Settings,
  Screen,
}

export default telephone
