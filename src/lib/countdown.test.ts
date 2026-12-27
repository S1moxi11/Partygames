import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { countdown } from './countdown'

describe('compte à rebours', () => {
  beforeEach(() => void vi.useFakeTimers({ now: 0 }))
  afterEach(() => void vi.useRealTimers())

  it('descend de seconde en seconde jusqu’à zéro', () => {
    const timer = countdown(2_000, Date.now)
    const seen = [timer.read()]
    const stop = timer.subscribe(() => {
      if (timer.read() !== seen.at(-1)) seen.push(timer.read())
    })
    vi.advanceTimersByTime(3_000)
    expect(seen).toEqual([2, 1, 0])
    stop()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('ne change jamais entre deux battements, même si l’heure tourne', () => {
    let time = 999.9
    const timer = countdown(2_000, () => time)
    expect(timer.read()).toBe(2)
    time = 1_000.1
    expect(timer.read()).toBe(2)
    timer.subscribe(() => {})
    vi.advanceTimersByTime(120)
    expect(timer.read()).toBe(1)
  })

  it('reste muet sans échéance', () => {
    const timer = countdown(null, Date.now)
    timer.subscribe(() => {
      throw new Error('aucun battement attendu')
    })
    vi.advanceTimersByTime(1_000)
    expect(timer.read()).toBeNull()
  })
})
