import { describe, expect, it } from 'vitest'
import { drawCards, memoryDeck } from './deck'
import { seeded, shuffle } from './random'
import { clean, sameAnswer, startsWithLetter } from './text'
import { leaders, tally } from './vote'

describe('tirage sans répétition', () => {
  it('épuise le paquet avant de revoir une carte', () => {
    const memory = memoryDeck()
    const rng = seeded(1)
    const items = Array.from({ length: 30 }, (_, i) => `carte ${i}`)
    const seen = new Set<string>()
    for (let i = 0; i < 6; i++) {
      for (const card of drawCards(memory, rng, 'test', items, 5, (x) => x)) {
        expect(seen.has(card)).toBe(false)
        seen.add(card)
      }
    }
    expect(seen.size).toBe(30)
  })

  it('ne donne jamais deux fois la même carte dans un tirage', () => {
    const memory = memoryDeck()
    const rng = seeded(2)
    const items = Array.from({ length: 12 }, (_, i) => String(i))
    for (let i = 0; i < 50; i++) {
      const hand = drawCards(memory, rng, 'test', items, 7, (x) => x)
      expect(new Set(hand).size).toBe(7)
    }
    expect(drawCards(memory, rng, 'test', items, 99, (x) => x)).toHaveLength(12)
  })

  it('ne ressort pas immédiatement les dernières cartes une fois le paquet épuisé', () => {
    const memory = memoryDeck()
    const rng = seeded(5)
    const items = Array.from({ length: 40 }, (_, i) => String(i))
    let last: string[] = []
    for (let i = 0; i < 60; i++) {
      const hand = drawCards(memory, rng, 'test', items, 4, (x) => x)
      expect(hand.some((card) => last.includes(card))).toBe(false)
      last = hand
    }
  })
})

describe('comparaison de réponses', () => {
  it('tolère accents, articles, pluriels et petites fautes', () => {
    expect(sameAnswer('la Bière', 'biere')).toBe(true)
    expect(sameAnswer('des chats', 'Chat')).toBe(true)
    expect(sameAnswer('hipopotame', 'Hippopotame')).toBe(true)
    expect(sameAnswer('Cœur', 'coeur')).toBe(true)
    expect(sameAnswer('vin', 'pin')).toBe(false)
    expect(sameAnswer('Cidre', 'Bière')).toBe(false)
    expect(sameAnswer('', 'Bière')).toBe(false)
  })

  it('reconnaît la première lettre avec ou sans article', () => {
    expect(startsWithLetter('Éléphant', 'E')).toBe(true)
    expect(startsWithLetter('l’Italie', 'I')).toBe(true)
    expect(startsWithLetter('La Rochelle', 'L')).toBe(true)
    expect(startsWithLetter('Banane', 'C')).toBe(false)
    expect(startsWithLetter('  ', 'C')).toBe(false)
  })

  it('coupe un texte sans casser les emojis', () => {
    expect(clean('  un   deux ', 20)).toBe('un deux')
    expect(clean('🎉🎉🎉', 2)).toBe('🎉🎉')
    expect(clean(42, 5)).toBe('')
  })
})

describe('votes et hasard', () => {
  it('compte les voix et trouve les ex æquo', () => {
    const counts = tally({ a: 'x', b: 'x', c: 'y', d: 'y', e: 'z' })
    expect(counts).toEqual({ x: 2, y: 2, z: 1 })
    expect(leaders(counts).sort()).toEqual(['x', 'y'])
    expect(leaders({})).toEqual([])
  })

  it('mélange sans perdre d’élément', () => {
    const items = Array.from({ length: 20 }, (_, i) => i)
    const mixed = shuffle(seeded(9), items)
    expect(mixed).not.toEqual(items)
    expect([...mixed].sort((a, b) => a - b)).toEqual(items)
  })
})
