import { describe, expect, it } from 'vitest'
import { makePlayers } from '@/games/testing'
import { describeShots, ofName } from './report'

const players = makePlayers(3)
const [first, second, third] = players.map(({ name }) => name) as [string, string, string]

describe('compte rendu des tirs', () => {
  it('élide devant une voyelle', () => {
    expect(ofName('Inès')).toBe('d’Inès')
    expect(ofName('Léa')).toBe('de Léa')
  })

  it('regroupe les cases d’une même victime, puis les coulés, puis les ploufs', () => {
    const text = describeShots(
      [
        { cell: 0, by: 'j1', hits: [] },
        { cell: 10, by: 'j1', hits: [{ player: 'j2', sunk: 0 }] },
        { cell: 11, by: 'j1', hits: [{ player: 'j2', sunk: 0 }] },
        { cell: 27, by: 'j1', hits: [{ player: 'j3', sunk: 2 }] },
      ],
      players,
      8,
    )
    expect(text).toBe(
      `touche ${second} en C2 et D2, coule le torpilleur ${ofName(third)} en D4 et fait plouf en A1`,
    )
  })

  it('distingue le bateau du tireur de celui des autres', () => {
    const both = describeShots(
      [{ cell: 5, by: 'j2', hits: [{ player: 'j1', sunk: 0 }, { player: 'j2', sunk: 0 }] }],
      players,
      8,
    )
    expect(both).toBe(`touche ${first} et son propre bateau en F1`)
    const own = describeShots([{ cell: 5, by: 'j2', hits: [{ player: 'j2', sunk: 5 }] }], players, 8)
    expect(own).toBe('coule son propre porte-avions en F1')
  })

  it('ne dit la case d’un obus unique qu’une fois', () => {
    const hits = [
      { player: 'j1', sunk: 3 },
      { player: 'j3', sunk: 0 },
    ]
    expect(describeShots([{ cell: 0, by: 'j2', hits }], players, 8)).toBe(
      `touche ${third} et coule le sous-marin ${ofName(first)} en A1`,
    )
  })

  it('fait parler la foudre', () => {
    const bolts = [3, 9].map((cell) => ({ cell, by: null, hits: [] }))
    expect(describeShots(bolts, players, 8)).toBe('frappe l’eau en D1 et B2')
  })
})
