/** Compte à rebours lisible par React. */
export interface Countdown {
  /** Secondes restantes, ou `null` sans échéance. */
  read(): number | null
  subscribe(notify: () => void): () => void
}

const BEAT = 120

/** La lecture ne change qu'à chaque battement, jamais au milieu d'un rendu. */
export function countdown(endsAt: number | null, now: () => number): Countdown {
  const measure = () =>
    endsAt === null ? null : Math.max(0, Math.ceil((endsAt - now()) / 1000))
  let seconds = measure()
  return {
    read: () => seconds,
    subscribe(notify) {
      if (endsAt === null) return () => {}
      const id = setInterval(() => {
        seconds = measure()
        notify()
      }, BEAT)
      return () => clearInterval(id)
    },
  }
}
