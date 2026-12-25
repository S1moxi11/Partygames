import { useEffect, useEffectEvent } from 'react'

/** Effet joué à l'arrivée sur un écran, puis à chaque changement de `key`. */
export function useCue(key: string | number, cue: () => void): void {
  const run = useEffectEvent(cue)
  useEffect(() => {
    // Laisse l'écran s'afficher, et ignore le double montage de développement.
    const id = setTimeout(() => run(), 30)
    return () => clearTimeout(id)
  }, [key])
}
