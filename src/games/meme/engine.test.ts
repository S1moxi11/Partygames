import { describe, expect, it } from 'vitest'
import { Bench, makePlayers } from '@/games/testing'
import { engine, isOutdated, VOTE_SECONDS, type MemeAction, type MemeConfig, type Note } from './engine'
import { templateOf } from './templates'

const CONFIG: MemeConfig = { rounds: 2, seconds: 60, themed: true }

const bench = (patch: Partial<MemeConfig> = {}, count = 4, mode: 'online' | 'local' = 'online', seed = 1) =>
  new Bench(engine, { players: makePlayers(count), config: { ...CONFIG, ...patch }, mode, seed })

type B = ReturnType<typeof bench>

const caption = (b: B, id: string, text = `mème de ${id}`, done = true) =>
  b.act(id, { type: 'legender', texts: [text], done })

/** Tout le monde écrit : on arrive au vote. */
const toVote = (b: B) => {
  for (const id of b.state.ids) caption(b, id)
}

const vote = (b: B, notes: Record<string, Note>) => {
  for (const [id, note] of Object.entries(notes)) {
    b.act(id, { type: 'noter', meme: b.state.at, note })
  }
}

describe('Make It Meme : création', () => {
  it('montre le même modèle et le même thème à tout le monde', () => {
    const b = bench()
    const [one, two] = [b.view('j1'), b.view('j2')]
    expect(one.template).toBe(two.template)
    expect(one.theme).toBeTruthy()
    expect(one.theme).toBe(two.theme)
    expect(bench({ themed: false }).view().theme).toBeNull()
  })

  it('garde les légendes secrètes et bornées à leur zone', () => {
    const b = bench()
    const { zones } = templateOf(b.state.template)
    b.act('j1', { type: 'legender', texts: Array(9).fill('mot '.repeat(80)), done: false })
    const mine = b.view('j1').texts
    expect(mine).toHaveLength(zones.length)
    mine.forEach((text, i) => expect(text.length).toBeLessThanOrEqual(zones[i]!.max))
    expect(b.view('j2').texts).toEqual([])
    expect(JSON.stringify(b.view('j2'))).not.toContain('mot')
  })

  it('refuse une légende entièrement vide, mais accepte de revenir dessus', () => {
    const b = bench()
    caption(b, 'j1', '   ')
    expect(b.view('j1').done).toBe(false)
    caption(b, 'j1', 'ça')
    expect(b.view('j1').done).toBe(true)
    expect(b.view().waiting).toEqual(['j2', 'j3', 'j4'])
    caption(b, 'j1', 'ça', false)
    expect(b.view().waiting).toContain('j1')
  })

  it('ramasse les brouillons quand le temps est écoulé', () => {
    const b = bench()
    caption(b, 'j1')
    caption(b, 'j2', 'pas fini', false)
    b.wait(61_000)
    expect(b.view().phase).toBe('creation')
    b.wait(1_000)
    expect(b.view()).toMatchObject({ phase: 'vote', meme: { total: 2 } })
    expect([...b.state.order].sort()).toEqual(['j1', 'j2'])
  })

  it('l’hôte peut changer de modèle, pas les autres', () => {
    const b = bench()
    const before = b.state.template
    expect(b.act('j2', { type: 'passer' })).toBe(false)
    b.host({ type: 'passer' })
    expect(b.state.template).not.toBe(before)
    expect(b.view()).toMatchObject({ phase: 'creation', turn: 0, swappable: true })
  })

  it('ne change plus de modèle dès qu’un mème est validé', () => {
    const b = bench()
    caption(b, 'j3')
    const before = b.state
    expect(b.view().swappable).toBe(false)
    expect(b.host({ type: 'passer' })).toBe(false)
    expect(b.state).toBe(before)
  })

  it('ignore un brouillon renvoyé à l’identique', () => {
    const b = bench()
    expect(caption(b, 'j2', 'pas fini', false)).toBe(true)
    expect(caption(b, 'j2', 'pas fini', false)).toBe(false)
    expect(caption(b, 'j2', 'pas fini')).toBe(true)
  })

  it('sans aucun mème, propose un autre modèle au lieu de voter dans le vide', () => {
    const b = bench()
    const before = b.state.template
    b.wait(62_000)
    expect(b.view()).toMatchObject({ phase: 'creation', turn: 0 })
    expect(b.state.template).not.toBe(before)
  })
})

describe('Make It Meme : vote', () => {
  it('interdit de juger son propre mème, côté hôte', () => {
    const b = bench()
    toVote(b)
    const author = b.state.order[0]!
    expect(b.view(author).meme).toMatchObject({ mine: true, voters: 3 })
    expect(b.act(author, { type: 'noter', meme: 0, note: 'up' })).toBe(false)
    expect(b.state.votes).toEqual({})
  })

  it('ne trahit pas l’auteur, même par la liste des absents', () => {
    const b = bench()
    toVote(b)
    const author = b.state.order[0]!
    const other = b.state.ids.find((id) => id !== author)!
    vote(b, { [other]: 'up' })
    for (const viewer of [...b.state.ids.filter((id) => id !== author), null]) {
      const view = b.view(viewer)
      expect(view.waiting).toEqual([])
      expect(view.meme!.mine).toBe(false)
      expect(JSON.stringify({ ...view, scores: {}, meme: { ...view.meme, texts: [] } })).not.toContain(author)
    }
  })

  it('passe au suivant quand tout le monde a voté, sans attendre la fin du chrono', () => {
    const b = bench()
    toVote(b)
    const [first] = b.state.order
    const others = b.state.ids.filter((id) => id !== first)
    vote(b, { [others[0]!]: 'up', [others[1]!]: 'meh' })
    // On peut changer d'avis tant que le mème est à l'écran.
    vote(b, { [others[0]!]: 'down' })
    b.wait(2_000)
    expect(b.view().meme!.index).toBe(0)
    vote(b, { [others[2]!]: 'up' })
    b.wait(1_000)
    expect(b.view().meme!.index).toBe(1)
    expect(b.state.tallies[0]).toEqual({ up: 1, meh: 1, down: 1 })
  })

  it('un vote en retard ne déborde pas sur le mème suivant', () => {
    const b = bench()
    toVote(b)
    b.wait(VOTE_SECONDS * 1000 + 100)
    expect(b.view().meme!.index).toBe(1)
    const voter = b.state.ids.find((id) => id !== b.state.order[1])!
    expect(b.act(voter, { type: 'noter', meme: 0, note: 'up' })).toBe(false)
    expect(b.act(voter, { type: 'noter', meme: 1, note: 'génial' as Note })).toBe(false)
    expect(b.act(voter, { type: 'noter', meme: 1, note: 'up' })).toBe(true)
  })

  it('classe la manche, puis la partie', () => {
    const b = bench()
    for (let turn = 0; turn < 2; turn++) {
      toVote(b)
      while (b.view().phase === 'vote') {
        const author = b.state.order[b.state.at]!
        const note: Note = author === 'j3' ? 'up' : author === 'j1' ? 'meh' : 'down'
        vote(b, Object.fromEntries(b.state.ids.filter((id) => id !== author).map((id) => [id, note])))
        b.wait(1_000)
      }
      const view = b.view()
      expect(view.phase).toBe('podium')
      expect(view.results).toHaveLength(4)
      expect(view.results[0]).toMatchObject({ author: 'j3', points: 6, tally: { up: 3 } })
      expect(view.results[1]).toMatchObject({ author: 'j1', points: 3 })
      expect(view.gained).toEqual({ j1: 3, j2: 0, j3: 6, j4: 0 })
      expect(b.act('j2', { type: 'suite' })).toBe(false)
      b.host({ type: 'suite' })
    }
    const end = b.view()
    expect(end.phase).toBe('fin')
    expect(end.scores).toEqual({ j1: 6, j2: 0, j3: 12, j4: 0 })
    expect(end.results).toHaveLength(8)
    expect(new Set(end.results.map(({ template }) => template)).size).toBe(2)
  })
})

describe('Make It Meme : un seul téléphone', () => {
  it('chacun écrit à son tour, puis la tablée compte les pouces', () => {
    const b = bench({ rounds: 1, seconds: 0 }, 3, 'local')
    for (const id of ['j1', 'j2', 'j3']) {
      expect(b.match.handoff()?.to).toBe(id)
      caption(b, id)
    }
    expect(b.match.handoff()).toBeNull()
    expect(b.view()).toMatchObject({ phase: 'vote', meme: { total: 3, voters: 2 } })
    // Trois pouces pour deux votants : l'auteur s'est compté.
    expect(b.act(null, { type: 'compter', meme: 0, up: 2, down: 1 })).toBe(false)
    expect(b.act(null, { type: 'compter', meme: 0, up: -1, down: 0 })).toBe(false)
    b.act(null, { type: 'compter', meme: 0, up: 1, down: 0 })
    expect(b.state.tallies).toEqual([{ up: 1, meh: 1, down: 0 }])
    b.act(null, { type: 'compter', meme: 1, up: 2, down: 0 })
    b.act(null, { type: 'compter', meme: 2, up: 0, down: 2 })
    expect(b.view().results.map(({ points }) => points)).toEqual([4, 3, 0])
    // Une seule manche : pas de podium intermédiaire.
    expect(b.view().phase).toBe('fin')
  })

  it('le chrono part quand on prend le téléphone et passe au suivant à la fin', () => {
    const b = bench({ rounds: 1, seconds: 60 }, 3, 'local')
    b.wait(120_000)
    expect(b.view().endsAt).toBeNull()
    b.act('j1', { type: 'taken' })
    expect(b.view().endsAt).not.toBeNull()
    b.act('j1', { type: 'legender', texts: ['à moitié'], done: false })
    b.wait(62_000)
    expect(b.match.handoff()?.to).toBe('j2')
    expect(b.view().endsAt).toBeNull()
    b.act('j2', { type: 'taken' })
    caption(b, 'j2')
    expect(b.view().endsAt).toBeNull()
    caption(b, 'j3')
    expect(b.view()).toMatchObject({ phase: 'vote', meme: { total: 3 } })
  })
})

describe('Make It Meme : solidité', () => {
  it('écarte une partie enregistrée avec des images qui ont changé', () => {
    const b = bench()
    expect(isOutdated(b.state)).toBe(false)
    toVote(b)
    expect(isOutdated(b.state)).toBe(false)
    expect(isOutdated({ ...b.state, template: 'image-retirée' })).toBe(true)
    // Même image, mais plus le même nombre de légendes.
    const texts = [...b.state.texts.j1!, 'de trop']
    expect(isOutdated({ ...b.state, texts: { ...b.state.texts, j1: texts } })).toBe(true)
    const { template } = b.state
    const tally = { up: 1, meh: 0, down: 0 }
    const souvenir = { author: 'j1', template, texts, tally, points: 2 }
    expect(isOutdated({ ...b.state, album: [{ ...souvenir, texts: b.state.texts.j1! }] })).toBe(false)
    expect(isOutdated({ ...b.state, album: [souvenir] })).toBe(true)
  })

  it.each([1, 2, 3, 4, 5, 6])('survit à une table indisciplinée (tirage %i)', (seed) => {
    const local = seed % 2 === 0
    const count = 2 + seed
    const b = bench({ rounds: 3 }, count, local ? 'local' : 'online', seed)
    let guard = 0
    while (b.view().phase !== 'fin' && guard++ < 4_000) {
      const by = b.match.handoff()?.to ?? (local ? null : b.state.ids[Math.floor(b.rng() * count)]!)
      const meme = b.state.at
      const actions: MemeAction[] = [
        { type: 'legender', texts: ['x'.repeat(300), 'y'], done: b.rng() < 0.8 },
        { type: 'noter', meme, note: (['up', 'meh', 'down'] as const)[Math.floor(b.rng() * 3)]! },
        { type: 'compter', meme, up: Math.floor(b.rng() * count), down: Math.floor(b.rng() * 2) },
        { type: 'suite' },
      ]
      b.act(by, actions[Math.floor(b.rng() * actions.length)]!, b.rng() < 0.4)
      if (b.rng() < 0.2) b.wait(800)
    }
    const view = b.view()
    expect(view.phase).toBe('fin')
    const total = Object.values(view.scores).reduce((sum, value) => sum + value, 0)
    expect(total).toBe(view.results.reduce((sum, { points }) => sum + points, 0))
    for (const { points, tally } of view.results) {
      expect(points).toBe(tally.up * 2 + tally.meh)
      expect(tally.up + tally.meh + tally.down).toBeLessThanOrEqual(count - 1)
    }
  })
})
