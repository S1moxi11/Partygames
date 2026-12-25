import { describe, expect, it } from 'vitest'
import { Bench, makePlayers } from '../testing'
import { engine, type TimesUpConfig } from './engine'

const config: TimesUpConfig = {
  seconds: 30,
  cards: 20,
  themes: [],
  teams: [
    { name: 'Rose', color: '#ff5d9e', players: ['j1', 'j2'] },
    { name: 'Bleu', color: '#22c3e6', players: ['j3', 'j4', 'j5'] },
  ],
}

const bench = (patch: Partial<TimesUpConfig> = {}, seed = 1) =>
  new Bench(engine, {
    players: makePlayers(5),
    config: { ...config, ...patch },
    mode: 'local',
    seed,
  })

describe('Time’s Up', () => {
  it('alterne les équipes et fait tourner l’orateur', () => {
    const b = bench()
    const speakers: (string | null)[] = []
    for (let i = 0; i < 6; i++) {
      const { team, teams } = b.view()
      speakers.push(teams[team]!.speaker)
      b.act(null, { type: 'demarrer' })
      b.wait(30_000)
      b.act(null, { type: 'valider' })
    }
    const rose = speakers.filter((id) => ['j1', 'j2'].includes(id!))
    const bleu = speakers.filter((id) => ['j3', 'j4', 'j5'].includes(id!))
    expect(rose).toEqual(['j1', 'j2', 'j1'])
    expect(bleu).toEqual(['j3', 'j4', 'j5'])
  })

  it('remet une carte passée sous le paquet et la compte si elle est trouvée ensuite', () => {
    const b = bench({ cards: 3 })
    b.act(null, { type: 'demarrer' })
    const first = b.view().card!.text
    b.act(null, { type: 'passer' })
    b.act(null, { type: 'trouve' })
    b.act(null, { type: 'trouve' })
    expect(b.view().card!.text).toBe(first)
    b.act(null, { type: 'trouve' })
    expect(b.state.phase).toBe('recap')
    expect(b.view().plays.map((play) => play.found)).toEqual([true, true, true])
    b.act(null, { type: 'valider' })
    expect(b.state.phase).toBe('manche')
    expect(b.view().teams.map((team) => team.total).toSorted()).toEqual([0, 3])
  })

  it('garde la dernière carte au récapitulatif et permet de corriger', () => {
    const b = bench()
    b.act(null, { type: 'demarrer' })
    b.act(null, { type: 'trouve' })
    b.wait(30_000)
    expect(b.view().plays.map((play) => play.found)).toEqual([true, false])
    b.act(null, { type: 'corriger', index: 1 })
    expect(b.view().found).toBe(2)
    const { team } = b.state
    b.act(null, { type: 'valider' })
    expect(b.view().teams[team]!.total).toBe(2)
    expect(b.view().left).toBe(18)
  })

  it('met le chrono en pause', () => {
    const b = bench()
    b.act(null, { type: 'demarrer' })
    b.wait(10_000)
    b.act(null, { type: 'pause' })
    b.wait(120_000)
    expect(b.state.phase).toBe('jeu')
    expect(b.act(null, { type: 'trouve' })).toBe(false)
    b.act(null, { type: 'reprendre' })
    b.wait(19_000)
    expect(b.state.phase).toBe('jeu')
    b.wait(1_500)
    expect(b.state.phase).toBe('recap')
  })

  it('rejoue exactement les mêmes cartes dans les trois manches', () => {
    for (let seed = 0; seed < 20; seed++) {
      const b = bench({}, seed)
      const seen: Set<string>[] = [new Set(), new Set(), new Set()]
      for (let guard = 0; guard < 3000 && b.state.phase !== 'fin'; guard++) {
        const { phase, stage } = b.state
        if (phase === 'pret') b.act(null, { type: 'demarrer' })
        else if (phase === 'jeu') {
          const text = b.view().card!.text
          const ok = b.rng() < 0.6
          if (ok) seen[stage]!.add(text)
          b.act(null, { type: ok ? 'trouve' : 'passer' })
          b.wait(4_000)
        } else if (phase === 'recap') b.act(null, { type: 'valider' })
        else b.act(null, { type: 'manche-suivante' })
      }
      expect(b.state.phase).toBe('fin')
      expect(seen[0]!.size).toBe(20)
      expect(seen[1]).toEqual(seen[0])
      expect(seen[2]).toEqual(seen[0])
      expect(b.state.points.flat().reduce((a, c) => a + c, 0)).toBe(60)
      expect(b.view().winners.length).toBeGreaterThan(0)
    }
  })
})
