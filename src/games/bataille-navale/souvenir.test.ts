import { describe, expect, it } from 'vitest'
import { Bench, makePlayers } from '../testing'
import { engine, type NavalConfig } from './engine'
import { cellsOf } from './geometry'
import { headlineOf, recapOf, standingsOf } from './souvenir'

const CONFIG: NavalConfig = {
  format: 'arene',
  tempo: 'tour',
  volley: 'un',
  fleet: 'legere',
  size: 8,
  radar: false,
  storm: false,
  seconds: 0,
  goal: 'survie',
}

/** Joue toute la partie : chacun tire sur la première case adverse encore intacte. */
function play(count: number, mode: 'online' | 'local', patch: Partial<NavalConfig> = {}) {
  const players = makePlayers(count)
  const b = new Bench(engine, { players, config: { ...CONFIG, ...patch }, mode, seed: 3 })
  const early: unknown[] = []
  for (let i = 0; i < 900 && b.state.phase !== 'fin'; i++) {
    for (const id of [...players.map((player) => player.id), null]) early.push(recapOf(b.view(id), players))
    const { phase, crew, fleets, shots, turn, fallen } = b.state
    if (phase === 'placement') {
      for (const id of crew) b.act(id, { type: 'placer', ships: fleets[id]!, ready: true })
    } else if (phase === 'tir') {
      const fired = new Set(shots.map(({ cell }) => cell))
      const out = new Set(fallen.flat())
      const cell = crew
        .filter((id) => id !== turn!.by && !out.has(id))
        .flatMap((id) => fleets[id]!.flatMap((ship) => cellsOf(ship, b.state.size)))
        .find((item) => !fired.has(item))!
      b.act(turn!.by, { type: 'tirer', cell })
    } else b.host({ type: 'suite' })
  }
  return { b, players, early }
}

describe('souvenir de Bataille Navale', () => {
  it('ne révèle aucune flotte avant la fin', () => {
    const { b, early } = play(4, 'online')
    expect(b.state.phase).toBe('fin')
    expect(early.length).toBeGreaterThan(20)
    expect(early.every((recap) => recap === null)).toBe(true)
  })

  it('montre toutes les flottes, les épaves et les impacts', () => {
    const { b, players } = play(4, 'online')
    const recap = recapOf(b.view('j2'), players)!
    expect(recap.mode).toBe('arene')
    expect(recap.hulls).toHaveLength(4 * 3)
    const [winner] = recap.winners
    // Seul le vainqueur garde un bateau à flot.
    expect(new Set(recap.hulls.filter(({ wreck }) => !wreck).map(({ player }) => player))).toEqual(new Set([winner]))
    expect(recap.marks).toHaveLength(b.state.shots.length)
    expect(recap.totals.shots).toBe(b.state.shots.length)
    expect(recap.standings.map(({ rank }) => rank)).toEqual([1, 2, 3, 4])
    expect(recap.standings[0]!.id).toBe(winner)
    expect(recapOf(b.view(null), players)).toEqual(recap)
  })

  it('reconnaît un duel et un tournoi', () => {
    const duel = play(2, 'online')
    expect(recapOf(duel.b.view(), duel.players)!.mode).toBe('duel')

    const cup = play(4, 'local', { format: 'tournoi' })
    const recap = recapOf(cup.b.view(), cup.players)!
    expect(recap.mode).toBe('tournoi')
    // Tout le monde est classé, mais seule la mer de la finale est dessinée.
    expect(recap.standings).toHaveLength(4)
    expect(recap.crew).toHaveLength(2)
    expect(new Set(recap.hulls.map(({ player }) => player))).toEqual(new Set(recap.crew))
    // Les chiffres, eux, couvrent tous les duels.
    expect(recap.totals.shots).toBeGreaterThan(cup.b.state.shots.length)
  })

  it('donne le même rang à ceux qui coulent ensemble, le meilleur tireur en tête', () => {
    const { b, players } = play(3, 'online')
    const view = b.view()
    const tied = { ...view, ranking: [['j1'], ['j2', 'j3']], winners: ['j1'], gained: { j1: 9, j2: 1, j3: 4 } }
    expect(standingsOf(tied).map(({ id, rank }) => `${rank}:${id}`)).toEqual(['1:j1', '2:j3', '2:j2'])
    expect(headlineOf(tied, players)).toBe('Joueur 1 règne sur les mers')
    expect(headlineOf({ ...tied, winners: ['j1', 'j2'] }, players)).toBe('Joueur 1 et Joueur 2 règnent sur les mers')
  })
})
