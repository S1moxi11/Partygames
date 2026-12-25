import { describe, expect, it } from 'vitest'
import { Bench, makePlayers } from '../testing'
import { engine, type QuiPourraitConfig } from './engine'

const config: QuiPourraitConfig = { moods: ['soft', 'amis'], count: 5, showVoters: false }

describe('Qui pourrait', () => {
  it('garde les votes secrets jusqu’à la révélation', () => {
    const b = new Bench(engine, { players: makePlayers(4), config })
    b.act('j1', { type: 'vote', target: 'j3' })
    expect(b.view('j2').result).toBeNull()
    expect(b.view('j2').myVote).toBeNull()
    expect(b.view('j1').myVote).toBe('j3')
    expect(b.view('j2').waiting).toEqual(['j2', 'j3', 'j4'])
    b.act('j2', { type: 'vote', target: 'j3' })
    b.act('j3', { type: 'vote', target: 'j3' })
    b.act('j4', { type: 'vote', target: 'j1' })
    const { result } = b.view('j2')
    expect(result).toEqual({ counts: { j3: 3, j1: 1 }, total: 4, winners: ['j3'], votes: null })
    expect(b.state.scores).toEqual({ j1: 1, j2: 1, j3: 1, j4: 0 })
    expect(b.state.hits.j3).toBe(1)
  })

  it('montre les votants seulement si l’option est active', () => {
    const b = new Bench(engine, { players: makePlayers(3), config: { ...config, showVoters: true } })
    for (const id of ['j1', 'j2', 'j3']) b.act(id, { type: 'vote', target: 'j2' })
    expect(b.view('j1').result?.votes).toEqual({ j1: 'j2', j2: 'j2', j3: 'j2' })
  })

  it('enchaîne le bon nombre de questions, toutes différentes et dans l’ambiance choisie', () => {
    const b = new Bench(engine, { players: makePlayers(3), config })
    const seen = new Set<string>()
    while (b.state.phase !== 'fin') {
      seen.add(b.view().question.text)
      expect(['soft', 'amis']).toContain(b.view().question.mood)
      for (const id of b.state.ids) b.act(id, { type: 'vote', target: 'j1' })
      b.host({ type: 'suivante' })
    }
    expect(seen.size).toBe(5)
    expect(b.state.hits.j1).toBe(5)
  })

  it('en 1 téléphone, compte les désignations sans vote individuel', () => {
    const b = new Bench(engine, { players: makePlayers(3), config, mode: 'local' })
    expect(b.view().waiting).toEqual([])
    b.act(null, { type: 'designer', targets: ['j2', 'j3', 'j2', 'inconnu'] })
    expect(b.state.hits).toEqual({ j1: 0, j2: 1, j3: 1 })
    expect(b.state.index).toBe(1)
    b.act(null, { type: 'suivante' })
    expect(b.state.index).toBe(2)
  })

  it('n’attend pas les absents si l’hôte force', () => {
    const b = new Bench(engine, { players: makePlayers(4), config })
    b.act('j2', { type: 'vote', target: 'j1' })
    b.host({ type: 'force' })
    expect(b.view().result?.total).toBe(1)
    b.host({ type: 'suivante' })
    b.host({ type: 'force' })
    expect(b.state.index).toBe(2)
  })
})
