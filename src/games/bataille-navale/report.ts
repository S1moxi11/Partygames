import type { Player, PlayerId } from '@/core/engine'
import { findPlayer, listNames } from '@/core/players'
import type { ShotView } from './engine'
import { cellName } from './geometry'

const NAMES: Record<number, string> = {
  2: 'torpilleur',
  3: 'sous-marin',
  4: 'croiseur',
  5: 'porte-avions',
}

export const shipName = (length: number) => NAMES[length] ?? 'bateau'

/** « de Léa », « d’Inès ». */
export function ofName(name: string): string {
  return /^[aeiouyhàâäéèêëîïôöùûü]/i.test(name) ? `d’${name}` : `de ${name}`
}

/**
 * Ce qu'ont fait les obus d'un même tireur, en une phrase dont il est le sujet :
 * « touche Léa en C2 et D2, coule le croiseur de Tom en F5 et fait plouf en A1 ».
 */
export function describeShots(shots: readonly ShotView[], players: Player[], size: number): string {
  const name = (id: PlayerId) => findPlayer(players, id).name
  const cells = (list: readonly number[]) => listNames(list.map((cell) => cellName(cell, size)))
  // Un seul obus : sa case n'est dite qu'une fois, à la fin.
  const alone = shots.length === 1
  const at = (list: readonly number[]) => (alone ? '' : ` en ${cells(list)}`)
  const touched = new Map<string, number[]>()
  const sunk: string[] = []
  const missed: number[] = []

  for (const { cell, by, hits } of shots) {
    if (hits.length === 0) missed.push(cell)
    for (const { player, sunk: length } of hits) {
      if (length === 0) continue
      const ship = shipName(length)
      const owned = player === by ? `son propre ${ship}` : `le ${ship} ${ofName(name(player))}`
      sunk.push(`coule ${owned}${at([cell])}`)
    }
    const burning = hits.filter((hit) => hit.sunk === 0)
    if (burning.length === 0) continue
    const who = listNames(
      burning.map(({ player }) => (player === by ? 'son propre bateau' : name(player))),
    )
    touched.set(who, [...(touched.get(who) ?? []), cell])
  }

  const splash = shots[0]?.by === null ? 'frappe l’eau' : 'fait plouf'
  const story = listNames([
    ...[...touched].map(([who, list]) => `touche ${who}${at(list)}`),
    ...sunk,
    ...(missed.length > 0 ? [`${splash}${at(missed)}`] : []),
  ])
  return alone ? `${story} en ${cellName(shots[0]!.cell, size)}` : story
}
