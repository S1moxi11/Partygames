import { describe, expect, it } from 'vitest'
import { makePlayers } from '../testing'
import type { Meme, MemeView } from './engine'
import { recapOf } from './souvenir'

const players = makePlayers(4)
const meme = (author: string, points: number): Meme => ({
  author,
  template: 'drake',
  texts: ['a', 'b'],
  tally: { up: points / 2, meh: 0, down: 1 },
  points,
})
const results = [meme('j2', 6), meme('j1', 2)]
const view = (phase: MemeView['phase'], scores = { j1: 4, j2: 9, j3: 4, j4: 0 }) => ({ phase, results, scores })

describe('souvenir d’un mème', () => {
  it('ne signe rien avant la fin des votes', () => {
    expect(recapOf(view('creation'), results[0]!, players)).toBeNull()
    expect(recapOf(view('vote'), results[0]!, players)).toBeNull()
  })

  it('réserve le podium au mème de la soirée', () => {
    const evening = recapOf(view('fin'), results[0]!, players)!
    expect(evening).toMatchObject({ title: 'Le mème de la soirée', author: 'j2', votes: '3 Génial, 1 Nul', points: 6 })
    // À égalité, le même rang. Sans point, pas de marche.
    expect(evening.podium).toEqual([
      { id: 'j2', rank: 1, points: 9 },
      { id: 'j1', rank: 2, points: 4 },
      { id: 'j3', rank: 2, points: 4 },
    ])
    expect(recapOf(view('fin'), results[1]!, players)!.podium).toEqual([])
    expect(recapOf(view('podium'), results[0]!, players)).toMatchObject({ title: 'Le mème de la manche', podium: [] })
  })

  it('ne parle pas de mème de la manche quand personne n’a ri', () => {
    const flop = meme('j1', 0)
    expect(recapOf({ phase: 'podium', results: [flop], scores: {} }, flop, players)!.title).toBe('Souvenir de soirée')
  })
})
