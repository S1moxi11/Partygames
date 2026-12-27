import { useEffect, useEffectEvent } from 'react'

/** Agit tout seul quand le temps est écoulé. `null` : pas de limite. */
export function useDeadline(endsAt: number | null, now: () => number, onEnd: () => void): void {
  const end = useEffectEvent(onEnd)
  const read = useEffectEvent(now)
  useEffect(() => {
    if (endsAt === null) return
    const id = setTimeout(() => end(), Math.max(0, endsAt - read()))
    return () => clearTimeout(id)
  }, [endsAt])
}
