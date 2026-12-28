import type { Player, PlayerId } from '@/core/engine'
import { findPlayer, listNames } from '@/core/players'
import type { NavalView, Tally } from './engine'
import type { Ship } from './geometry'

/** Ce que raconte la carte souvenir. Rien n'existe avant la fin de la partie. */

export interface Standing extends Tally {
  id: PlayerId
  rank: number
  points: number
}

/** Classement à plat. Coulés par la même salve : même rang, le meilleur tireur en tête. */
export function standingsOf(view: NavalView): Standing[] {
  const points = (id: PlayerId) => view.gained[id] ?? 0
  return view.ranking.flatMap((group, index) => {
    const rank = view.ranking.slice(0, index).reduce((sum, list) => sum + list.length, 1)
    return [...group]
      .sort((a, b) => points(b) - points(a))
      .map((id) => ({
        id,
        rank,
        points: points(id),
        ...(view.tally[id] ?? { shots: 0, hits: 0, sunk: 0 }),
      }))
  })
}

/** « Léa et Tom règnent sur les mers » */
export function headlineOf({ winners }: NavalView, players: readonly Player[]): string {
  const names = listNames(winners.map((id) => findPlayer(players, id).name))
  return `${names} ${winners.length > 1 ? 'règnent' : 'règne'} sur les mers`
}

export type SeaMode = 'duel' | 'tournoi' | 'arene'

export interface SeaRecap {
  mode: SeaMode
  headline: string
  winners: PlayerId[]
  size: number
  hulls: { ship: Ship; player: PlayerId; wreck: boolean }[]
  /** Cases frappées, et les joueurs qui y ont été touchés. */
  marks: { cell: number; victims: PlayerId[] }[]
  /** Flottes dans l'eau à la dernière bataille : toutes, ou les deux de la finale. */
  crew: PlayerId[]
  standings: Standing[]
  totals: Tally
}

const shipKey = (player: PlayerId, { at, down }: Ship) => `${player}:${at}:${down}`

/** Bateaux de tout le monde, épaves comprises. Vide tant que les flottes sont secrètes. */
export function hullsOf({ fleets, wrecks }: NavalView): SeaRecap['hulls'] {
  const sunk = new Set(wrecks.map((ship) => shipKey(ship.player, ship)))
  return Object.entries(fleets ?? {}).flatMap(([player, ships]) =>
    ships.map((ship) => ({ ship, player, wreck: sunk.has(shipKey(player, ship)) })),
  )
}

export function recapOf(view: NavalView, players: readonly Player[]): SeaRecap | null {
  if (view.phase !== 'fin') return null
  const standings = standingsOf(view)
  const sum = (key: keyof Tally) => standings.reduce((total, item) => total + item[key], 0)
  return {
    mode: view.duel ? 'tournoi' : view.crew.length === 2 ? 'duel' : 'arene',
    headline: headlineOf(view, players),
    winners: view.winners,
    size: view.size,
    hulls: hullsOf(view),
    marks: Object.entries(view.marks).map(([cell, victims]) => ({ cell: Number(cell), victims })),
    crew: view.crew.map(({ id }) => id),
    standings,
    totals: { shots: sum('shots'), hits: sum('hits'), sunk: sum('sunk') },
  }
}
