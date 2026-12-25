import { useMemo } from 'react'
import type { PlayMode, Player } from '@/core/engine'
import type { AnyModule, GameId } from '@/games/types'
import { configKey, useSettings } from './settings'

type Bag = Record<string, unknown>

function isBag(value: unknown): value is Bag {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Reprend les réglages enregistrés, sauf ceux dont la forme a changé depuis. */
function merge(defaults: Bag, saved: unknown): Bag {
  if (!isBag(saved)) return defaults
  const out: Bag = { ...defaults }
  for (const [key, value] of Object.entries(defaults)) {
    const candidate = saved[key]
    const sameShape =
      typeof candidate === typeof value && Array.isArray(candidate) === Array.isArray(value)
    if (candidate !== undefined && candidate !== null && sameShape) out[key] = candidate
  }
  return out
}

export function buildConfig(
  module: AnyModule,
  saved: unknown,
  players: Player[],
  mode: PlayMode,
): unknown {
  const config = merge(module.defaults(players, mode) as Bag, saved)
  return module.adapt?.(config, players, mode) ?? config
}

/** Réglages prêts à jouer pour ce groupe, et de quoi les modifier. */
export function useConfig(
  game: GameId | null,
  module: AnyModule | null,
  players: Player[],
  mode: PlayMode,
): [unknown, (config: unknown) => void] {
  const saved = useSettings((state) => (game ? state.configs[configKey(game, mode)] : undefined))
  const setConfig = useSettings((state) => state.setConfig)
  const config = useMemo(
    () => (module ? buildConfig(module, saved, players, mode) : null),
    [module, saved, players, mode],
  )
  return [config, (next) => game && setConfig(game, mode, next)]
}
