import type { GameModule } from '@/games/types'
import {
  engine,
  type QuiPourraitAction,
  type QuiPourraitConfig,
  type QuiPourraitState,
  type QuiPourraitView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

const quiPourrait: GameModule<
  QuiPourraitState,
  QuiPourraitAction,
  QuiPourraitView,
  QuiPourraitConfig
> = {
  engine,
  defaults: () => ({ moods: ['soft', 'amis'], count: 15, showVoters: true }),
  problem: (config) => (config.moods.length === 0 ? 'Choisis au moins une ambiance' : null),
  Settings,
  Screen,
}

export default quiPourrait
