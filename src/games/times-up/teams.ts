import type { Player, PlayerId } from '@/core/engine'
import type { Team } from './engine'

export const LOOKS = [
  { name: 'Équipe rose', color: '#ff5d9e' },
  { name: 'Équipe cyan', color: '#22c3e6' },
  { name: 'Équipe dorée', color: '#ffb520' },
  { name: 'Équipe verte', color: '#35c96f' },
] as const

/** Nombre d'équipes possible : deux personnes par équipe, ou libre sans prénoms. */
export function maxTeams(players: number): number {
  return players === 0 ? LOOKS.length : Math.min(LOOKS.length, Math.max(2, Math.floor(players / 2)))
}

/** Répartit les joueurs un par un, dans l'ordre reçu. */
export function dealTeams(ids: readonly PlayerId[], count: number): Team[] {
  return LOOKS.slice(0, count).map((look, team) => ({
    ...look,
    players: ids.filter((_, index) => index % count === team),
  }))
}

/** Garde les équipes choisies, retire les absents et place les nouveaux venus. */
export function settleTeams(teams: readonly Team[], players: readonly Player[]): Team[] {
  const ids = players.map((player) => player.id)
  const count = Math.min(Math.max(2, teams.length), maxTeams(ids.length))
  if (teams.length !== count) return dealTeams(ids, count)

  const placed = new Set<PlayerId>()
  const next = LOOKS.slice(0, count).map((look, index) => ({
    ...look,
    players: (teams[index]?.players ?? []).filter((id) => {
      if (!ids.includes(id) || placed.has(id)) return false
      placed.add(id)
      return true
    }),
  }))
  for (const id of ids) {
    if (placed.has(id)) continue
    const smallest = next.reduce((a, b) => (b.players.length < a.players.length ? b : a))
    smallest.players.push(id)
  }
  return next
}

/** Envoie un joueur dans l'équipe suivante. */
export function moveToNext(teams: readonly Team[], id: PlayerId): Team[] {
  const from = teams.findIndex((team) => team.players.includes(id))
  const to = (from + 1) % teams.length
  return teams.map((team, index) => {
    if (index === from) return { ...team, players: team.players.filter((item) => item !== id) }
    return index === to ? { ...team, players: [...team.players, id] } : team
  })
}
