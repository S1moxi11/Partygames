import { afterEach, describe, expect, it, vi } from 'vitest'
import { makePlayers } from '@/games/testing'
import { arrange, fade, loadFaces, mix } from './exportCard'

describe('mise en page d’une carte', () => {
  const fixed = (...heights: number[]) => () => heights.map((h) => ({ min: h, max: h }))
  const end = ({ rows, scale }: ReturnType<typeof arrange>) => {
    const last = rows.at(-1)!
    return (last.y + last.h) * scale
  }

  it('garde sa taille et se centre quand tout tient', () => {
    const { scale, rows } = arrange(fixed(100, 100), 900, 1000, 20)
    expect(scale).toBe(1)
    expect(rows[0]!.y).toBeCloseTo(1000 - end({ scale, rows }))
    expect(rows[1]!.y).toBeGreaterThanOrEqual(rows[0]!.y + 120)
  })

  it('rétrécit plutôt que de déborder', () => {
    const page = arrange(fixed(700, 700, 300), 900, 1000, 20)
    expect(page.scale).toBeLessThan(1)
    expect(end(page)).toBeLessThanOrEqual(1000)
  })

  it('tient compte des textes qui raccourcissent quand la place s’élargit', () => {
    // Une aire de texte constante : plus large, donc moins haute.
    const page = arrange((width) => [{ min: 1_200_000 / width, max: 1_200_000 / width }], 900, 1000)
    expect(page.scale).toBeGreaterThan(0.8)
    expect(end(page)).toBeLessThanOrEqual(1000)
  })

  it('donne la place libre aux blocs souples, sans dépasser leur maximum', () => {
    const { rows } = arrange(
      () => [
        { min: 100, max: 100 },
        { min: 100, max: 250 },
        { min: 100, max: 2000 },
      ],
      900,
      1000,
      0,
    )
    expect(rows.map(({ h }) => Math.round(h))).toEqual([100, 250, 650])
  })
})

describe('couleurs', () => {
  it('mélange et estompe', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(fade('#ff5d9e', 0.5)).toBe('#ff5d9e80')
    expect(fade('#ff5d9e', 0)).toBe('#ff5d9e00')
  })
})

describe('portraits', () => {
  afterEach(() => vi.unstubAllGlobals())
  const [ana, ben, cleo] = makePlayers(3)
  const crowd = [{ ...ana!, photo: 'aaaaaaaa' }, { ...ben!, photo: 'bbbbbbbb' }, cleo!]

  it('laisse l’avatar quand la photo manque ou ne se lit pas', async () => {
    vi.stubGlobal(
      'Image',
      class {
        src = ''
        decode = () => (this.src === 'bonne' ? Promise.resolve() : Promise.reject(new Error('illisible')))
      },
    )
    const all = await loadFaces(crowd, (mark) => (mark === 'aaaaaaaa' ? 'bonne' : 'cassée'))
    expect([...all.keys()]).toEqual([ana!.id])
    expect((await loadFaces(crowd, () => undefined)).size).toBe(0)
  })

  it('n’attend pas indéfiniment une image', async () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'Image',
      class {
        src = ''
        decode = () => new Promise(() => {})
      },
    )
    const faces = loadFaces(crowd, () => 'lente')
    await vi.advanceTimersByTimeAsync(3_000)
    expect((await faces).size).toBe(0)
    vi.useRealTimers()
  })
})
