import type { GameModule } from '@/games/types'
import {
  engine,
  type BombeAction,
  type BombeConfig,
  type BombeState,
  type BombeView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

const bombe: GameModule<BombeState, BombeAction, BombeView, BombeConfig> = {
  engine,
  defaults: () => ({
    fuse: 'normale',
    lives: 3,
    kinds: ['categorie', 'contient', 'debut'],
    dares: false,
  }),
  problem: (config) => (config.kinds.length === 0 ? 'Choisis au moins un type de défi' : null),
  Settings,
  Screen,
}

export default bombe
