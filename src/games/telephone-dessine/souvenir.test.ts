import { describe, expect, it } from 'vitest'
import { encodePoints, ERASER, type Drawing } from '@/canvas/strokes'
import { Bench, makePlayers } from '../testing'
import { engine, type TelephoneConfig } from './engine'
import { chainOf, effortOf, topDrawings } from './souvenir'

const CONFIG: TelephoneConfig = { start: 'ecrire', write: 0, draw: 0, ambiance: 'fun' }

/** Un dessin d'autant plus travaillé qu'il a de traits. */
const art = (strokes: number, c = '#1b1b2f'): Drawing =>
  Array.from({ length: strokes }, (_, i) => ({ c, w: 10, d: encodePoints([0, i / 20, 1, i / 20]) }))

/** Joue jusqu'à l'album. `ink` donne le nombre de traits de chacun. */
function play(count: number, patch: Partial<TelephoneConfig> = {}, ink = (id: string) => Number(id.slice(1))) {
  const b = new Bench(engine, { players: makePlayers(count), config: { ...CONFIG, ...patch } })
  for (let step = 0; step < count; step++) {
    for (const id of b.state.order) {
      const { task } = b.view(id)
      b.act(id, task!.kind === 'texte' ? { type: 'rendre', text: `${id} étape ${step}` } : { type: 'rendre', art: art(ink(id)) })
    }
  }
  return b
}

describe('souvenirs de Téléphone Dessiné', () => {
  it('n’exporte rien tant que l’album n’est pas fini', () => {
    const b = play(4)
    expect(b.view('j1').phase).toBe('album')
    expect(chainOf(b.view('j1'), 0)).toBeNull()
    expect(topDrawings(b.view('j1'))).toEqual([])
    b.host({ type: 'terminer' })
    expect(chainOf(b.view('j1'), 0)).not.toBeNull()
    expect(chainOf(b.view('j1'), 9)).toBeNull()
  })

  it('associe chaque dessin à la phrase qu’il a inspirée', () => {
    const b = play(5)
    b.host({ type: 'terminer' })
    const pages = b.state.books[2]!
    const chain = chainOf(b.view('j3'), 2)!
    expect(chain).toMatchObject({ number: 3, total: 5, owner: pages[0]!.by })
    expect(chain.opening).toEqual({ by: pages[0]!.by, text: `${pages[0]!.by} étape 0` })
    expect(chain.steps.map(({ by }) => by)).toEqual([pages[1]!.by, pages[3]!.by])
    expect(chain.steps.map(({ said }) => said?.by)).toEqual([pages[2]!.by, pages[4]!.by])
  })

  it('accepte une chaîne qui finit sur un dessin, ou qui commence au hasard', () => {
    const even = play(4)
    even.host({ type: 'terminer' })
    expect(chainOf(even.view(), 0)!.steps.at(-1)!.said).toBeNull()

    const drawn = play(3, { start: 'hasard' })
    drawn.host({ type: 'terminer' })
    const chain = chainOf(drawn.view(), 0)!
    expect(chain.opening!.by).toBeNull()
    expect(chain.opening!.text).not.toBe('')
    expect(chain.owner).toBe(drawn.state.books[0]![1]!.by)
  })

  it('raconte la même chose sur tous les téléphones', () => {
    const b = play(4)
    b.host({ type: 'terminer' })
    for (const id of ['j2', 'j3', null]) {
      expect(chainOf(b.view(id), 1)).toEqual(chainOf(b.view('j1'), 1))
    }
  })

  it('retient les dessins les plus travaillés, chaque chaîne représentée', () => {
    const b = play(8)
    b.host({ type: 'terminer' })
    const top = topDrawings(b.view())
    expect(top).toHaveLength(6)
    // Le meilleur dessin d'une chaîne passe avant le deuxième d'une autre.
    const best = b.state.books.map((pages) =>
      Math.max(...pages.map((page) => (page.kind === 'dessin' ? page.art.length : 0))),
    )
    const kept = top.map(({ art: drawing }) => drawing.length).sort((x, y) => y - x)
    expect(kept).toEqual([...best].sort((x, y) => y - x).slice(0, 6))
    expect(top.every(({ prompt }) => /étape/.test(prompt))).toBe(true)
  })

  it('ignore les feuilles blanches, et ne compte pas la gomme', () => {
    const b = play(3, {}, () => 0)
    b.host({ type: 'terminer' })
    expect(topDrawings(b.view())).toEqual([])
    expect(effortOf(art(5, ERASER))).toBe(0)
    expect(effortOf(art(3))).toBeGreaterThan(effortOf(art(2)))
  })
})
