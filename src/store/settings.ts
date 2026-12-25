import { create } from 'zustand'
import type { DeckMemory } from '@/core/deck'
import type { PlayMode } from '@/core/engine'
import type { GameId } from '@/games/types'
import { setHaptics } from '@/lib/haptics'
import { setMuted } from '@/lib/sound'
import { load, save } from '@/lib/storage'

interface Saved {
  muted: boolean
  haptics: boolean
  /** Derniers réglages utilisés pour chaque jeu. */
  configs: Record<string, unknown>
}

interface Settings extends Saved {
  toggleMuted(): void
  toggleHaptics(): void
  setConfig(game: GameId, mode: PlayMode, config: unknown): void
}

const saved: Saved = { muted: false, haptics: true, configs: {}, ...load<Partial<Saved>>('settings') }
setMuted(saved.muted)
setHaptics(saved.haptics)

export const configKey = (game: GameId, mode: PlayMode) => `${game}:${mode}`

export const useSettings = create<Settings>((set, get) => ({
  ...saved,
  toggleMuted() {
    const muted = !get().muted
    setMuted(muted)
    set({ muted })
  },
  toggleHaptics() {
    const haptics = !get().haptics
    setHaptics(haptics)
    set({ haptics })
  },
  setConfig(game, mode, config) {
    set({ configs: { ...get().configs, [configKey(game, mode)]: config } })
  },
}))

useSettings.subscribe(({ muted, haptics, configs }) => save('settings', { muted, haptics, configs }))

/** Cartes déjà vues, conservées d'une soirée à l'autre. */
export const deckMemory: DeckMemory = {
  seen: (deck) => load<string[]>(`vu:${deck}`) ?? [],
  save: (deck, keys) => save(`vu:${deck}`, keys),
}
