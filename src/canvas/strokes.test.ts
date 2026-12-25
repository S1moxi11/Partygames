import { describe, expect, it } from 'vitest'
import { seeded } from '@/core/random'
import {
  cutPoints,
  decodePoints,
  encodePoints,
  isStroke,
  lengthOf,
  sanitizeDrawing,
  simplify,
} from './strokes'

describe('tracés', () => {
  it('encode et décode sans perte visible', () => {
    const rng = seeded(3)
    const points = Array.from({ length: 200 }, () => rng())
    const back = decodePoints(encodePoints(points))
    expect(back).toHaveLength(points.length)
    back.forEach((value, i) => expect(Math.abs(value - points[i]!)).toBeLessThan(0.0002))
  })

  it('borne les coordonnées hors de la feuille', () => {
    expect(decodePoints(encodePoints([-2, 3]))).toEqual([0, 1])
  })

  it('simplifie une ligne droite en deux points et garde les virages', () => {
    const line = Array.from({ length: 50 }, (_, i) => [i / 50, i / 50]).flat()
    expect(simplify(line)).toHaveLength(4)
    const corner = [0, 0, 0.5, 0, 1, 0, 1, 0.5, 1, 1]
    expect(simplify(corner)).toEqual([0, 0, 1, 0, 1, 1])
  })

  it('rejoue un geste à vitesse constante', () => {
    const corner = [0, 0, 0.2, 0, 0.2, 0.6]
    expect(lengthOf(corner)).toBeCloseTo(0.8)
    expect(cutPoints(corner, 0)).toEqual([0, 0, 0, 0])
    expect(cutPoints(corner, 1)).toEqual(corner)
    const half = cutPoints(corner, 0.5)
    expect(half.slice(0, 4)).toEqual([0, 0, 0.2, 0])
    expect(half[5]).toBeCloseTo(0.2)
  })

  it('écarte les traits invalides venus du réseau', () => {
    const good = { c: '#ff0000', w: 12, d: encodePoints([0.1, 0.1, 0.4, 0.4]) }
    expect(isStroke(good)).toBe(true)
    expect(sanitizeDrawing([good, null, { c: 'red', w: 1, d: 'AAAA' }, { ...good, w: -4 }])).toEqual([
      good,
    ])
    expect(sanitizeDrawing('nope')).toEqual([])
  })
})
