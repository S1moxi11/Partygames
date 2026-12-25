import { describe, expect, it } from 'vitest'
import { makePlayers } from '@/games/testing'
import { dealTeams, maxTeams, moveToNext, settleTeams } from './teams'

const everyone = (teams: { players: string[] }[]) => teams.flatMap((team) => team.players).sort()

describe('équipes du Time’s Up', () => {
  it('répartit tout le monde de façon équilibrée', () => {
    const ids = makePlayers(7).map((player) => player.id)
    const teams = dealTeams(ids, 3)
    expect(everyone(teams)).toEqual([...ids].sort())
    expect(teams.map((team) => team.players.length)).toEqual([3, 2, 2])
  })

  it('limite les équipes à deux personnes minimum, sauf sans prénoms', () => {
    expect([0, 4, 5, 6, 8, 16].map(maxTeams)).toEqual([4, 2, 2, 3, 4, 4])
  })

  it('garde les choix, retire les absents et place les nouveaux dans la plus petite équipe', () => {
    const players = makePlayers(5)
    const teams = dealTeams(['j1', 'j2', 'j3', 'parti'], 2)
    const next = settleTeams(teams, players)
    expect(everyone(next)).toEqual(['j1', 'j2', 'j3', 'j4', 'j5'])
    expect(next[0]!.players.slice(0, 2)).toEqual(['j1', 'j3'])
    expect(Math.abs(next[0]!.players.length - next[1]!.players.length)).toBeLessThanOrEqual(1)
  })

  it('refait les équipes quand il n’y a plus assez de monde pour toutes', () => {
    const teams = dealTeams(makePlayers(8).map((player) => player.id), 4)
    expect(settleTeams(teams, makePlayers(4))).toHaveLength(2)
  })

  it('déplace un joueur vers l’équipe suivante, en boucle', () => {
    const teams = dealTeams(['j1', 'j2', 'j3', 'j4'], 2)
    const once = moveToNext(teams, 'j1')
    expect(once[1]!.players).toContain('j1')
    expect(moveToNext(once, 'j1')[0]!.players).toContain('j1')
  })
})
