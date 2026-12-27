import type { GameModule } from '@/games/types'
import {
  engine,
  type InsightAction,
  type InsightConfig,
  type InsightState,
  type InsightView,
} from './engine'
import { Screen } from './Screen'
import { Settings } from './Settings'

const insight: GameModule<InsightState, InsightAction, InsightView, InsightConfig> = {
  engine,
  defaults: (_, mode) => ({
    moods: ['chill', 'fun'],
    // Sur un seul téléphone, faire écrire tout le monde à chaque question traîne en longueur.
    formats: mode === 'local' ? ['cible', 'portrait', 'qui'] : ['auteurs', 'cible', 'portrait', 'qui'],
    count: 8,
    seconds: mode === 'local' ? 0 : 60,
  }),
  problem: ({ moods, formats }, players) =>
    moods.length === 0
      ? 'Choisis au moins une ambiance'
      : formats.length === 0 && players.length > 2
        ? 'Choisis au moins une épreuve'
        : null,
  Settings,
  Screen,
}

export default insight
