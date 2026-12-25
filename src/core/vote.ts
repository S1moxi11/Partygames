import type { PlayerId } from './engine'

export type Votes = Record<PlayerId, PlayerId>

export function tally(votes: Votes): Record<PlayerId, number> {
  const counts: Record<PlayerId, number> = {}
  for (const target of Object.values(votes)) counts[target] = (counts[target] ?? 0) + 1
  return counts
}

/** Joueurs arrivés en tête, ex æquo compris. */
export function leaders(counts: Record<PlayerId, number>): PlayerId[] {
  const top = Math.max(0, ...Object.values(counts))
  if (top === 0) return []
  return Object.keys(counts).filter((id) => counts[id] === top)
}

/** Ajoute des points sans modifier l'objet reçu. */
export function addScores(
  scores: Record<PlayerId, number>,
  gained: Record<PlayerId, number>,
): Record<PlayerId, number> {
  const next = { ...scores }
  for (const [id, points] of Object.entries(gained)) next[id] = (next[id] ?? 0) + points
  return next
}

/** Reprend les scores précédents pour les joueurs présents. */
export function carryScores(
  ids: readonly PlayerId[],
  previous: Record<PlayerId, number> | undefined,
): Record<PlayerId, number> {
  return Object.fromEntries(ids.map((id) => [id, previous?.[id] ?? 0]))
}
