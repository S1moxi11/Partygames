import type { GameModule } from '@/games/types'
import {
  engine,
  type FauxArtisteAction,
  type FauxArtisteConfig,
  type FauxArtisteState,
  type FauxArtisteView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

const fauxArtiste: GameModule<
  FauxArtisteState,
  FauxArtisteAction,
  FauxArtisteView,
  FauxArtisteConfig
> = {
  engine,
  defaults: () => ({ laps: 2, chrono: 0, secretVote: false, themes: [] }),
  Settings,
  Screen,
}

export default fauxArtiste
