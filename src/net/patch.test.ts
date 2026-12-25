import { describe, expect, it } from 'vitest'
import { int, pick, seeded, type Rng } from '@/core/random'
import { applyOps, diff, toJson, type Json } from './patch'

function randomJson(rng: Rng, depth: number): Json {
  const kind = depth <= 0 ? int(rng, 0, 3) : int(rng, 0, 5)
  if (kind === 0) return null
  if (kind === 1) return rng() < 0.5
  if (kind === 2) return int(rng, 0, 5)
  if (kind === 3) return pick(rng, ['', 'a', 'é', '🎉', 'mot'])
  if (kind === 4) return Array.from({ length: int(rng, 0, 4) }, () => randomJson(rng, depth - 1))
  const out: { [key: string]: Json } = {}
  for (let i = int(rng, 0, 4); i > 0; i--) {
    out[pick(rng, ['a', 'b', 'c', 'constructor', 'toString', '0'])] = randomJson(rng, depth - 1)
  }
  return out
}

function mutate(rng: Rng, value: Json, depth: number): Json {
  if (rng() < 0.25) return randomJson(rng, depth)
  if (Array.isArray(value)) {
    const copy = value.map((item) => (rng() < 0.4 ? mutate(rng, item, depth - 1) : item))
    if (rng() < 0.3) copy.push(randomJson(rng, depth - 1))
    if (rng() < 0.3) copy.pop()
    return copy
  }
  if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value).filter(() => rng() < 0.85)
    return Object.fromEntries(
      entries.map(([key, item]) => [key, rng() < 0.4 ? mutate(rng, item, depth - 1) : item]),
    )
  }
  return value
}

describe('patch', () => {
  it('reconstruit toujours l’état d’arrivée', () => {
    const rng = seeded(7)
    for (let i = 0; i < 3000; i++) {
      const before = randomJson(rng, 4)
      const after = rng() < 0.7 ? mutate(rng, before, 4) : randomJson(rng, 4)
      const frozen = JSON.stringify(before)
      const ops = JSON.parse(JSON.stringify(diff(before, after)))
      expect(applyOps(before, ops)).toEqual(after)
      expect(JSON.stringify(before)).toBe(frozen)
    }
  })

  it('ne renvoie rien quand rien ne change', () => {
    const state = toJson({ a: [1, { b: 'x' }], c: null })
    expect(diff(state, toJson(state))).toEqual([])
  })

  it('conserve la référence des branches intactes', () => {
    const before = toJson({ dessin: ['trait'], temps: 3 }) as { dessin: Json; temps: Json }
    const after = toJson({ dessin: ['trait'], temps: 4 })
    const result = applyOps(before, diff(before, after)) as typeof before
    expect(result.dessin).toBe(before.dessin)
    expect(result.temps).toBe(4)
  })

  it('refuse un patch qui ne correspond pas', () => {
    expect(() => applyOps({ a: 1 }, [['=', ['x', 'y'], 1]])).toThrow()
    expect(() => applyOps([1], [['=', [4], 1]])).toThrow()
  })
})
