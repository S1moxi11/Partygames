import { describe, expect, it } from 'vitest'
import { encodePoints, type Drawing } from '@/canvas/strokes'
import { Bench, makePlayers } from '../testing'
import { engine, kindOf, sentencesFor, type Ambiance, type TelephoneConfig } from './engine'

const config: TelephoneConfig = { start: 'ecrire', write: 45, draw: 90, ambiance: 'fun' }
const art = (seed: number): Drawing => [
  { c: '#1b1b2f', w: 10, d: encodePoints([seed / 100, 0.1, 0.5, 0.5]) },
]

const bench = (count = 4, patch: Partial<TelephoneConfig> = {}) =>
  new Bench(engine, { players: makePlayers(count), config: { ...config, ...patch } })
type B = ReturnType<typeof bench>

function work(b: B, id: string, tag: string) {
  const { task } = b.view(id)
  return b.act(
    id,
    task!.kind === 'texte' ? { type: 'rendre', text: tag } : { type: 'rendre', art: art(1) },
  )
}

describe('Téléphone Dessiné', () => {
  it('fait passer chaque chaîne une seule fois entre toutes les mains', () => {
    for (const count of [3, 4, 5, 8]) {
      const b = bench(count)
      const { order } = b.state
      for (let step = 0; step < count; step++) for (const id of order) work(b, id, `${id}-${step}`)
      expect(b.state.phase).toBe('album')
      for (const pages of b.state.books) {
        expect(pages).toHaveLength(count)
        expect(new Set(pages.map((page) => page.by)).size).toBe(count)
        pages.forEach((page, i) => expect(page.kind).toBe(kindOf(config, i)))
      }
    }
  })

  it('ne sort une phrase osée que si l’ambiance le demande', () => {
    const hot = new Set(sentencesFor('hot'))
    const openings = (ambiance: Ambiance) =>
      Array.from({ length: 12 }, () => bench(8, { start: 'hasard', ambiance }).state.books).flatMap(
        (books) => books.map(([page]) => (page?.kind === 'texte' ? hot.has(page.text) : null)),
      )
    expect(new Set(openings('fun'))).toEqual(new Set([false]))
    expect(new Set(openings('hot'))).toEqual(new Set([true]))
    // Une partie enregistrée avant l'arrivée du réglage reste tous publics.
    expect(sentencesFor(undefined as never)).toEqual(sentencesFor('fun'))
    expect(sentencesFor('melange')).toHaveLength(sentencesFor('fun').length + hot.size)
  })

  it('ne montre que la page précédente, sans son auteur', () => {
    const b = bench(3)
    for (const id of b.state.order) work(b, id, `secret-${id}`)
    const [first] = b.state.order as [string]
    const { task } = b.view(first)
    expect(task?.kind).toBe('dessin')
    expect(task?.previous).toMatchObject({ kind: 'texte', by: null })
    const seen = JSON.stringify(b.view(first))
    expect(seen.match(/secret-/g)).toHaveLength(1)
    expect(seen).not.toContain(`secret-${first}`)
  })

  it('termine l’étape à la fin du temps en gardant les brouillons', () => {
    const b = bench(3)
    const [a, c, d] = b.state.order as [string, string, string]
    b.act(a, { type: 'rendre', text: 'fini' })
    b.act(c, { type: 'brouillon', text: 'à moitié' })
    b.wait(45_000)
    expect(b.state.step).toBe(0)
    b.wait(3_600)
    expect(b.state.step).toBe(1)
    const texts = b.state.books.map((pages) => (pages[0]!.kind === 'texte' ? pages[0]!.text : ''))
    expect(texts.toSorted()).toEqual(['', 'fini', 'à moitié'])
    expect(b.view(d).waiting).toHaveLength(3)
  })

  it('permet de retoucher avant que tout le monde ait fini', () => {
    const b = bench(3)
    const [a] = b.state.order as [string]
    b.act(a, { type: 'rendre', text: 'brouillon' })
    expect(b.act(a, { type: 'rendre', text: 'autre' })).toBe(false)
    b.act(a, { type: 'retoucher' })
    expect(b.view(a).task?.done).toBe(false)
    b.act(a, { type: 'rendre', text: 'mieux' })
    expect(b.state.drafts[a]).toMatchObject({ text: 'mieux' })
  })

  it('part d’une phrase tirée au hasard sans la montrer aux autres', () => {
    const b = bench(3, { start: 'hasard' })
    const [first] = b.state.order as [string]
    expect(b.view(first).task).toMatchObject({ kind: 'dessin', previous: { kind: 'texte' } })
    const openings = b.state.books.map((pages) => (pages[0] as { text: string }).text)
    expect(new Set(openings).size).toBe(3)
    const seen = JSON.stringify(b.view(first))
    expect(openings.filter((text) => seen.includes(text))).toHaveLength(1)
    for (let step = 0; step < 3; step++) for (const id of b.state.order) work(b, id, 'x')
    expect(b.state.books.every((pages) => pages.length === 4)).toBe(true)
  })

  it('fait défiler l’album dans les deux sens, page par page', () => {
    const b = bench(3)
    for (let step = 0; step < 3; step++) for (const id of b.state.order) work(b, id, 'x')
    expect(b.view().album).toMatchObject({ index: 0, total: 3, length: 3 })
    expect(b.view().album?.pages).toHaveLength(1)
    expect(b.view().books).toBeNull()
    b.host({ type: 'page', delta: -1 })
    expect(b.view().album?.index).toBe(0)
    for (let i = 0; i < 3; i++) b.host({ type: 'page', delta: 1 })
    expect(b.view().album).toMatchObject({ index: 1 })
    b.host({ type: 'page', delta: -1 })
    expect(b.view().album).toMatchObject({ index: 0 })
    expect(b.view().album?.pages).toHaveLength(3)
    for (let i = 0; i < 7; i++) b.host({ type: 'page', delta: 1 })
    expect(b.state.phase).toBe('fin')
    expect(b.view().books).toHaveLength(3)
  })

  it('en 1 téléphone, fait une seule chaîne et lance le chrono une fois l’appareil en main', () => {
    const b = new Bench(engine, { players: makePlayers(4), config, mode: 'local' })
    const path: string[] = []
    while (b.match.handoff()) {
      const { to } = b.match.handoff()!
      path.push(to)
      expect(b.state.endsAt).toBeNull()
      b.wait(600_000)
      b.act(to, { type: 'taken' })
      expect(b.state.endsAt).not.toBeNull()
      work(b, to, 'x')
    }
    expect(path).toEqual(['j1', 'j2', 'j3', 'j4'])
    expect(b.state.books).toHaveLength(1)
    expect(b.state.phase).toBe('album')
  })
})
