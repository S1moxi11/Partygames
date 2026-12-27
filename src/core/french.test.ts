import { describe, expect, it } from 'vitest'
import { ofName, withName } from './french'

describe('élisions', () => {
  it('suit la première lettre du prénom', () => {
    const cases = {
      Léa: 'de Léa',
      Inès: 'd’Inès',
      Élodie: 'd’Élodie',
      Hugo: 'd’Hugo',
      Hamza: 'de Hamza',
      Yves: 'd’Yves',
      Yann: 'de Yann',
    }
    for (const [name, expected] of Object.entries(cases)) expect(ofName(name)).toBe(expected)
  })

  it('glisse un prénom dans une question', () => {
    expect(withName('Quel est le défaut de {nom} ?', 'Inès')).toBe('Quel est le défaut d’Inès ?')
    expect(withName('Quel est le défaut de {nom} ?', 'Tom')).toBe('Quel est le défaut de Tom ?')
    expect(withName('Qu’est-ce que {nom} cache ?', 'Alix')).toBe('Qu’est-ce qu’Alix cache ?')
    expect(withName('Que cache {nom} sous le lit de {nom} ?', 'Zoé')).toBe(
      'Que cache Zoé sous le lit de Zoé ?',
    )
  })
})
