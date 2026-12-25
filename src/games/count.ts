import { GAMES } from './registry'
import type { GameId } from './types'

/** Raison pour laquelle ce nombre de joueurs ne convient pas, ou `null`. */
export function countProblem(game: GameId, count: number): string | null {
  const { min, max, nameless } = GAMES[game]
  if (count === 0 && nameless) return null
  if (count < min) return `Il faut au moins ${min} joueurs`
  if (count > max) return `${max} joueurs maximum`
  return null
}
