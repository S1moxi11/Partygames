import type { GameModule } from '@/games/types'
import {
  engine,
  type NavalAction,
  type NavalConfig,
  type NavalState,
  type NavalView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

const batailleNavale: GameModule<NavalState, NavalAction, NavalView, NavalConfig> = {
  engine,
  defaults: (players, mode) => ({
    format: 'tournoi',
    // À plusieurs, tirer tous ensemble évite de regarder les autres jouer.
    tempo: mode === 'online' && players.length > 3 ? 'salve' : 'tour',
    // Trois obus par tour : le téléphone change moins souvent de mains.
    volley: mode === 'local' ? 'trois' : 'rejoue',
    fleet: mode === 'local' || players.length > 5 ? 'legere' : 'normale',
    size: 0,
    radar: true,
    storm: true,
    seconds: mode === 'local' ? 0 : 30,
    goal: 'survie',
  }),
  Settings,
  Screen,
}

export default batailleNavale
