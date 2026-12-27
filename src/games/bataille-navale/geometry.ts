import { pick, type Rng } from '@/core/random'

/** Géométrie de la grille. Les cases se comptent de gauche à droite, puis de haut en bas. */

export interface Ship {
  /** Case de la proue. */
  at: number
  len: number
  /** Couché vers le bas plutôt que vers la droite. */
  down: boolean
}

export const columnOf = (cell: number, size: number) => cell % size
export const rowOf = (cell: number, size: number) => Math.floor(cell / size)

/** « D7 » : une lettre pour la colonne, un chiffre pour la ligne. */
export function cellName(cell: number, size: number): string {
  return `${String.fromCharCode(65 + columnOf(cell, size))}${rowOf(cell, size) + 1}`
}

export function cellsOf({ at, len, down }: Ship, size: number): number[] {
  return Array.from({ length: len }, (_, i) => at + i * (down ? size : 1))
}

/** Le bateau tient tout entier dans la grille, sans passer d'une ligne à l'autre. */
export function isInside({ at, len, down }: Ship, size: number): boolean {
  const start = down ? rowOf(at, size) : columnOf(at, size)
  return Number.isInteger(at) && at >= 0 && at < size * size && start + len <= size
}

/** Bateaux qui se chevauchent dans une même flotte. */
export function overlaps(ship: Ship, others: readonly Ship[], size: number): boolean {
  const cells = new Set(others.flatMap((other) => cellsOf(other, size)))
  return cellsOf(ship, size).some((cell) => cells.has(cell))
}

/** Flotte complète, dans l'ordre demandé, ni hors grille ni en travers d'elle-même. */
export function isFleet(ships: readonly Ship[], lengths: readonly number[], size: number): boolean {
  return (
    ships.length === lengths.length &&
    ships.every(
      (ship, i) =>
        ship.len === lengths[i] && isInside(ship, size) && !overlaps(ship, ships.slice(0, i), size),
    )
  )
}

/** Toutes les places libres d'un bateau de cette longueur. */
export function openSpots(len: number, others: readonly Ship[], size: number): Ship[] {
  return Array.from({ length: size * size * 2 }, (_, i) => ({
    at: i >> 1,
    len,
    down: i % 2 === 1,
  })).filter((ship) => isInside(ship, size) && !overlaps(ship, others, size))
}

export function randomFleet(rng: Rng, lengths: readonly number[], size: number): Ship[] {
  return lengths.reduce<Ship[]>((fleet, len) => [...fleet, pick(rng, openSpots(len, fleet, size))], [])
}

/** Cases couvertes par le radar : un carré de 3 × 3, rogné au bord. */
export function radarZone(cell: number, size: number): number[] {
  const column = columnOf(cell, size)
  const row = rowOf(cell, size)
  return [-1, 0, 1].flatMap((dy) =>
    [-1, 0, 1].flatMap((dx) => {
      const [x, y] = [column + dx, row + dy]
      return x >= 0 && x < size && y >= 0 && y < size ? [y * size + x] : []
    }),
  )
}
