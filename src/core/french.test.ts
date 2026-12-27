import { describe, expect, it } from 'vitest'
import { fillBlanks, ofName, withName } from './french'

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

describe('phrases à trous', () => {
  const fill = (sentence: string, ...words: string[]) =>
    fillBlanks(sentence, words)
      .map(({ text }) => text || '…')
      .join('')

  it('contracte « de » et « à » avec l’article', () => {
    expect(fill('J’ai peur de ___.', 'le silence')).toBe('J’ai peur du silence.')
    expect(fill('J’ai peur de ___.', 'les impôts')).toBe('J’ai peur des impôts.')
    expect(fill('J’ai peur de ___.', 'un pigeon')).toBe('J’ai peur d’un pigeon.')
    expect(fill('J’ai peur de ___.', 'des miettes')).toBe('J’ai peur de miettes.')
    expect(fill('J’ai peur de ___.', 'des œufs')).toBe('J’ai peur d’œufs.')
    expect(fill('J’ai peur de ___.', 'la honte')).toBe('J’ai peur de la honte.')
    expect(fill('Je pense à ___.', 'le fromage')).toBe('Je pense au fromage.')
    expect(fill('Je pense à ___.', 'les impôts')).toBe('Je pense aux impôts.')
    expect(fill('Je pense à ___.', 'des miettes')).toBe('Je pense à des miettes.')
  })

  it('ne soude que ce qui se contracte', () => {
    const joined = (words: string[]) => fillBlanks('J’ai peur de ___.', words)[1]!.text
    expect(joined(['le silence'])).toBe('du silence')
    expect(joined(['la honte'])).toBe('la honte')
  })

  it('élide « que » devant une voyelle', () => {
    expect(fill('Rien de tel que ___ !', 'un mime')).toBe('Rien de tel qu’un mime !')
    expect(fill('Rien de tel que ___ !', 'le calme')).toBe('Rien de tel que le calme !')
  })

  it('met une majuscule en tête de phrase et de citation, pas après deux-points', () => {
    expect(fill('Le secret ? ___.', 'un mime')).toBe('Le secret ? Un mime.')
    expect(fill('Mon livre : « ___ ».', 'un mime')).toBe('Mon livre : « Un mime ».')
    expect(fill('Le secret : ___.', 'un mime')).toBe('Le secret : un mime.')
  })

  it('remplit les trous dans l’ordre et laisse les autres vides', () => {
    expect(fill('J’ai ___, il a ___.', 'un chat')).toBe('J’ai un chat, il a ….')
    expect(fill('Entre ___ et ___.', 'un chat', 'une oie')).toBe('Entre un chat et une oie.')
    expect(fillBlanks('J’ai ___.', [])).toEqual([
      { text: 'J’ai ', blank: null },
      { text: '', blank: 0 },
      { text: '.', blank: null },
    ])
  })
})
