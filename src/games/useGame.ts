import { useEffect, useState } from 'react'
import { loadGame } from './registry'
import type { AnyModule, GameId } from './types'

interface Loaded {
  id: GameId | null
  module: AnyModule | null
  failed: boolean
}

/** Charge le code et les données d'un jeu à la demande. */
export function useGame(id: GameId | null): Omit<Loaded, 'id'> & { retry(): void } {
  const [state, setState] = useState<Loaded>({ id: null, module: null, failed: false })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!id) return
    let stale = false
    loadGame(id).then(
      (module) => !stale && setState({ id, module, failed: false }),
      () => !stale && setState({ id, module: null, failed: true }),
    )
    return () => {
      stale = true
    }
  }, [id, attempt])

  const current = state.id === id ? state : { module: null, failed: false }
  return {
    module: current.module,
    failed: current.failed,
    retry: () => setAttempt((count) => count + 1),
  }
}
