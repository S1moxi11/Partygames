import { describe, expect, it } from 'vitest'
import { encodePoints, type Stroke } from '@/canvas/strokes'
import { Bench, makePlayers } from '../testing'
import { engine, type FauxArtisteConfig } from './engine'

const config: FauxArtisteConfig = { laps: 2, chrono: 0, secretVote: true, themes: [] }
const line: Stroke = { c: '#ff5d9e', w: 12, d: encodePoints([0.1, 0.1, 0.6, 0.6]) }

function bench(count = 4, patch: Partial<FauxArtisteConfig> = {}, seed = 1) {
  return new Bench(engine, { players: makePlayers(count), config: { ...config, ...patch }, seed })
}
type B = ReturnType<typeof bench>

const reveal = (b: B) => b.state.ids.forEach((id) => b.act(id, { type: 'vu' }))
const draw = (b: B) => {
  while (b.state.phase === 'dessin') {
    b.act(b.view().drawing, { type: 'tracer', strokes: [line] })
  }
}
const voteFor = (b: B, target: string) => {
  const other = b.state.ids.find((id) => id !== target)!
  for (const id of b.state.ids) b.act(id, { type: 'vote', target: id === target ? other : target })
}

describe('Le Faux Artiste', () => {
  it('ne tire un sujet réservé aux adultes que si on l’a choisi', () => {
    const topics = (themes: string[]) =>
      Array.from({ length: 80 }, (_, seed) => bench(3, { themes }, seed).state.category)
    expect(topics([])).not.toContain('Hot 18+')
    expect(new Set(topics(['Hot 18+']))).toEqual(new Set(['Hot 18+']))
    expect(new Set(topics(['Animal', 'Hot 18+']))).toEqual(new Set(['Animal', 'Hot 18+']))
  })

  it('cache le sujet à l’imposteur et l’identité de l’imposteur aux autres', () => {
    const b = bench()
    const { impostor, topic, category } = b.state
    expect(JSON.stringify(b.view(impostor))).not.toContain(topic)
    expect(b.view(impostor).mine).toMatchObject({ impostor: true, topic: null })
    expect(b.view(impostor).category).toBe(category)
    const other = b.state.ids.find((id) => id !== impostor)!
    expect(b.view(other).mine).toMatchObject({ impostor: false, topic })
    expect(b.view(other).impostor).toBeNull()
    expect(JSON.stringify(b.view(null))).not.toContain(topic)
  })

  it('n’accepte qu’un trait, du bon joueur, et compte les tours', () => {
    const b = bench()
    reveal(b)
    const current = b.view().drawing!
    const other = b.state.ids.find((id) => id !== current)!
    expect(b.act(other, { type: 'tracer', strokes: [line] })).toBe(false)
    expect(b.act(current, { type: 'tracer', strokes: [] })).toBe(false)
    b.act(current, { type: 'tracer', strokes: [line, line, line] })
    expect(b.state.strokes).toEqual([{ ...line, by: current }])
    draw(b)
    expect(b.state.phase).toBe('vote')
    expect(b.state.strokes).toHaveLength(8)
  })

  it('limite le temps en mode chronométré', () => {
    const b = bench(4, { chrono: 10 })
    reveal(b)
    const current = b.view().drawing!
    b.act(current, { type: 'commencer' })
    expect(b.wait(10_500)).toBe(false)
    expect(b.wait(3_000)).toBe(true)
    expect(b.view().drawing).not.toBe(current)
  })

  it('récompense les artistes quand l’imposteur est démasqué et se trompe', () => {
    const b = bench()
    reveal(b)
    draw(b)
    const { impostor } = b.state
    voteFor(b, impostor)
    b.host({ type: 'continuer' })
    expect(b.state.phase).toBe('chance')
    b.act(impostor, { type: 'deviner', text: 'une patate' })
    expect(b.view().topic).toBeNull()
    b.host({ type: 'juger', correct: false })
    expect(b.state.outcome).toBe('artistes')
    expect(b.state.scores[impostor]).toBe(0)
    expect(Object.values(b.state.gained)).toEqual([2, 2, 2])
  })

  it('laisse gagner l’imposteur s’il devine, s’il fuit ou en cas d’égalité', () => {
    const guessed = bench()
    reveal(guessed)
    draw(guessed)
    voteFor(guessed, guessed.state.impostor)
    guessed.host({ type: 'continuer' })
    guessed.act(guessed.state.impostor, { type: 'deviner', text: guessed.state.topic })
    expect(guessed.state.guess?.close).toBe(true)
    guessed.host({ type: 'juger', correct: true })
    expect(guessed.state.outcome).toBe('devine')

    const escaped = bench()
    reveal(escaped)
    draw(escaped)
    voteFor(escaped, escaped.state.ids.find((id) => id !== escaped.state.impostor)!)
    escaped.host({ type: 'continuer' })
    expect(escaped.state.outcome).toBe('fuite')
    expect(escaped.state.scores[escaped.state.impostor]).toBe(4)

    const tied = bench()
    reveal(tied)
    draw(tied)
    const [a, c, d, e] = tied.state.ids as [string, string, string, string]
    tied.act(a, { type: 'vote', target: c })
    tied.act(c, { type: 'vote', target: a })
    tied.act(d, { type: 'vote', target: a })
    tied.act(e, { type: 'vote', target: c })
    expect(tied.state.verdict?.accused).toBeNull()
  })

  it('permet de passer le tour d’un absent', () => {
    const b = bench()
    reveal(b)
    const current = b.view().drawing!
    b.host({ type: 'force' })
    expect(b.view().drawing).not.toBe(current)
    expect(b.state.strokes).toHaveLength(0)
  })

  it('en 1 téléphone, dessine sans écran de passage mais protège sujet et vote', () => {
    const b = new Bench(engine, { players: makePlayers(3), config, mode: 'local' })
    for (let i = 0; i < 3; i++) b.act(b.match.handoff()!.to, { type: 'vu' })
    expect(b.match.handoff()).toBeNull()
    while (b.state.phase === 'dessin') b.act(null, { type: 'tracer', strokes: [line] })
    expect(b.match.handoff()?.why).toBe('Vote en secret')
  })
})
