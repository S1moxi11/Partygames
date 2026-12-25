import { describe, expect, it } from 'vitest'
import { Bench, makePlayers } from '../testing'
import { engine, FUSES, type BombeConfig } from './engine'

const config: BombeConfig = { fuse: 'normale', lives: 2, kinds: ['categorie', 'fin'], dares: true }

function bench(count = 4, patch: Partial<BombeConfig> = {}, seed = 1) {
  return new Bench(engine, { players: makePlayers(count), config: { ...config, ...patch }, seed })
}
type B = ReturnType<typeof bench>

/** Laisse brûler la mèche et renvoie sa durée en secondes. */
function burn(b: B): number {
  const start = b.now
  while (b.state.phase === 'tic') b.wait(100)
  return (b.now - start) / 1000
}

describe('La Bombe', () => {
  it('explose toujours dans la fourchette annoncée, à des moments variés', () => {
    const lengths = Array.from({ length: 60 }, (_, seed) => {
      const b = bench(4, {}, seed)
      b.act(b.state.holder, { type: 'allumer' })
      return burn(b)
    })
    const { min, max } = FUSES.normale
    expect(Math.min(...lengths)).toBeGreaterThanOrEqual(min)
    expect(Math.max(...lengths)).toBeLessThanOrEqual(max + 0.2)
    expect(new Set(lengths.map(Math.round)).size).toBeGreaterThan(15)
  })

  it('ne révèle jamais l’heure de l’explosion ni le défi avant l’allumage', () => {
    const b = bench()
    expect(b.view(b.state.holder).challenge).toBeNull()
    b.act(b.state.holder, { type: 'allumer' })
    const seen = JSON.stringify(b.view(b.state.holder))
    for (const mark of b.state.marks) expect(seen).not.toContain(String(Math.floor(mark)))
    expect(b.view().challenge?.text).toBeTruthy()
  })

  it('fait monter la tension par paliers croissants', () => {
    const b = bench()
    b.host({ type: 'allumer' })
    const levels: number[] = []
    while (b.state.phase === 'tic') {
      if (levels.at(-1) !== b.state.level) levels.push(b.state.level)
      b.wait(100)
    }
    expect(levels).toEqual([0, 1, 2, 3, 4])
  })

  it('seul le porteur passe la bombe, et un double appui ne compte qu’une fois', () => {
    const b = bench()
    const first = b.state.holder
    b.act(first, { type: 'allumer' })
    b.wait(1000)
    const next = b.view().next
    expect(b.act(next, { type: 'passer', from: first })).toBe(false)
    expect(b.act(first, { type: 'passer', from: first })).toBe(true)
    expect(b.state.holder).toBe(next)
    expect(b.act(first, { type: 'passer', from: first })).toBe(false)
    expect(b.act(next, { type: 'passer', from: next })).toBe(false)
    b.wait(400)
    expect(b.act(next, { type: 'passer', from: next })).toBe(true)
  })

  it('retire une vie, donne un gage et saute les éliminés', () => {
    const b = bench(3, { lives: 1 })
    const loser = b.state.holder
    b.act(loser, { type: 'allumer' })
    burn(b)
    expect(b.state.seats.find((seat) => seat.id === loser)!.lives).toBe(0)
    expect(b.state.dare).toBeTruthy()
    b.host({ type: 'continuer' })
    expect(b.state.holder).not.toBe(loser)
    b.act(b.state.holder, { type: 'allumer' })
    for (let i = 0; i < 6; i++) {
      b.wait(400)
      b.act(b.state.holder, { type: 'passer', from: b.state.holder })
      expect(b.state.holder).not.toBe(loser)
    }
  })

  it('désigne le dernier survivant', () => {
    for (let seed = 0; seed < 30; seed++) {
      const b = bench(5, { dares: false }, seed)
      while (b.state.phase !== 'fin') {
        if (b.state.phase === 'pret') b.act(b.state.holder, { type: 'allumer' })
        else if (b.state.phase === 'tic') {
          b.wait(900)
          b.act(b.state.holder, { type: 'passer', from: b.state.holder })
        } else b.host({ type: 'continuer' })
      }
      const survivors = b.state.seats.filter((seat) => seat.lives > 0)
      expect(survivors.map((seat) => seat.id)).toEqual([b.state.winner])
      expect(b.state.scores[b.state.winner!]).toBe(1)
    }
  })

  it('en 1 téléphone, la tablée passe la bombe pour le porteur', () => {
    const b = new Bench(engine, { players: makePlayers(3), config, mode: 'local' })
    expect(b.state.seats.map((seat) => seat.id)).toEqual(['j1', 'j2', 'j3'])
    const { holder } = b.state
    b.act(null, { type: 'allumer' })
    b.wait(500)
    expect(b.act(null, { type: 'passer', from: holder })).toBe(true)
  })
})
