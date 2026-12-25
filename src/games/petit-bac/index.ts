import type { GameModule } from '@/games/types'
import {
  CATEGORY_COUNT,
  engine,
  PACKS,
  type PetitBacAction,
  type PetitBacConfig,
  type PetitBacState,
  type PetitBacView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

const petitBac: GameModule<PetitBacState, PetitBacAction, PetitBacView, PetitBacConfig> = {
  engine,
  defaults: () => ({
    categories: [...PACKS[0]!.categories],
    seconds: 90,
    laps: 3,
    hardLetters: false,
    stop: true,
    paper: true,
  }),
  problem: (config) =>
    config.categories.length < CATEGORY_COUNT.min
      ? `Choisis au moins ${CATEGORY_COUNT.min} catégories`
      : null,
  Settings,
  Screen,
}

export default petitBac
