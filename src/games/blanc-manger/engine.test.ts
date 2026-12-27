import { describe, expect, it } from 'vitest'
import data from '@/data/blanc-manger.json'
import { Bench, makePlayers } from '@/games/testing'
import { engine, holesOf, type CocoAction, type CocoConfig } from './engine'

const CONFIG: CocoConfig = { goal: 3, hand: 7, seconds: 60, ambiance: 'fun', luck: false }

const bench = (
  patch: Partial<CocoConfig> = {},
  count = 4,
  mode: 'online' | 'local' = 'online',
  seed = 1,
) => new Bench(engine, { players: makePlayers(count), config: { ...CONFIG, ...patch }, mode, seed })

type B = ReturnType<typeof bench>

const play = (b: B, id: string, from = 0) =>
  b.act(id, { type: 'jouer', cards: b.state.hands[id]!.slice(from, from + holesOf(b.state.blue)) })

const others = (b: B) => b.state.ids.filter((id) => id !== b.state.master)

const toReading = (b: B) => {
  for (const id of others(b)) play(b, id)
}

const readAll = (b: B, by: string | null = b.state.master) => {
  b.state.answers.forEach((_, index) => b.act(by, { type: 'lire', index }))
}

/** Une manche entière, remportée par `id` s'il n'est pas Maître. */
const win = (b: B, id: string) => {
  toReading(b)
  readAll(b)
  const index = Math.max(0, b.state.answers.findIndex(({ author }) => author === id))
  b.act(b.state.master, { type: 'couronner', index })
  b.host({ type: 'suite' })
}

const moodOf = new Map([...data.bleues, ...data.blanches].map(({ texte, ambiance }) => [texte, ambiance]))

describe('Blanc-Manger Coco : choix', () => {
  it('distribue des mains secrètes et sans doublon', () => {
    const b = bench({ hand: 10 }, 12)
    const all = Object.values(b.state.hands).flat()
    expect(all).toHaveLength(120)
    expect(new Set(all).size).toBe(120)
    const mine = b.view('j2')
    expect(mine.hand).toEqual(b.state.hands['j2'])
    const other = JSON.stringify(b.view('j3'))
    for (const card of mine.hand) expect(other).not.toContain(JSON.stringify(card))
    // Le Maître ne joue pas : il ne voit pas de main.
    expect(b.view(b.state.master).hand).toEqual([])
  })

  it('refuse une carte qui n’est pas en main, un doublon, et toute carte du Maître', () => {
    const b = bench()
    const [player, rival] = others(b)
    const holes = holesOf(b.state.blue)
    const stolen = b.state.hands[rival!]!.slice(0, holes)
    expect(b.act(player!, { type: 'jouer', cards: stolen })).toBe(false)
    expect(b.act(player!, { type: 'jouer', cards: b.state.hands[player!]!.slice(0, holes + 1) })).toBe(false)
    const [card] = b.state.hands[player!]!
    expect(b.act(player!, { type: 'jouer', cards: [card!, card!] })).toBe(false)
    expect(play(b, b.state.master)).toBe(false)
    expect(b.act('intrus', { type: 'jouer', cards: ['x'] })).toBe(false)
    expect(play(b, player!)).toBe(true)
  })

  it('laisse reprendre sa carte tant que tout le monde n’a pas joué', () => {
    const b = bench()
    const [one, two, three] = others(b) as [string, string, string]
    play(b, one)
    expect(b.view(one).played).toHaveLength(holesOf(b.state.blue))
    expect(b.view().waiting).toEqual([two, three])
    b.act(one, { type: 'reprendre' })
    expect(b.view(one).played).toEqual([])
    toReading(b)
    expect(b.view().phase).toBe('lecture')
    expect(b.act(one, { type: 'reprendre' })).toBe(false)
  })

  it('demande deux cartes, dans l’ordre, pour une phrase à deux trous', () => {
    const b = bench()
    for (let i = 0; i < 200 && holesOf(b.state.blue) < 2; i++) b.host({ type: 'passer' })
    expect(holesOf(b.state.blue)).toBe(2)
    const [player] = others(b)
    const [first, second] = b.state.hands[player!]!
    expect(b.act(player!, { type: 'jouer', cards: [first!] })).toBe(false)
    expect(b.act(player!, { type: 'jouer', cards: [second!, first!] })).toBe(true)
    expect(b.state.played[player!]).toEqual([second, first])
  })

  it('change toute une main, une seule fois par partie', () => {
    const b = bench()
    const [player] = others(b)
    const before = b.state.hands[player!]!
    expect(b.view(player!).swappable).toBe(true)
    expect(b.act(player!, { type: 'echanger' })).toBe(true)
    const next = b.state.hands[player!]!
    expect(next).toHaveLength(7)
    expect(next.some((card) => before.includes(card))).toBe(false)
    expect(b.view(player!).swappable).toBe(false)
    expect(b.act(player!, { type: 'echanger' })).toBe(false)
  })

  it('change de carte bleue tant que personne n’a joué, sur ordre du Maître ou de l’hôte', () => {
    const b = bench()
    const [player] = others(b)
    const before = b.state.blue
    expect(b.act(player!, { type: 'passer' })).toBe(false)
    expect(b.act(b.state.master, { type: 'passer' })).toBe(true)
    expect(b.state.blue).not.toBe(before)
    play(b, player!)
    expect(b.view().skippable).toBe(false)
    expect(b.host({ type: 'passer' })).toBe(false)
  })

  it('joue une carte au hasard pour les retardataires', () => {
    const b = bench()
    play(b, others(b)[0]!)
    b.wait(61_000)
    expect(b.view().phase).toBe('choix')
    b.wait(1_000)
    expect(b.view().phase).toBe('lecture')
    expect(b.state.answers).toHaveLength(3)
    for (const { author, cards } of b.state.answers) {
      for (const card of cards) expect(b.state.hands[author!]).toContain(card)
    }
  })

  it('sans aucune carte, passe la main au Maître suivant', () => {
    const b = bench()
    const { master } = b.state
    b.host({ type: 'force' })
    expect(b.view()).toMatchObject({ phase: 'choix', turn: 1 })
    expect(b.state.master).not.toBe(master)
  })
})

describe('Blanc-Manger Coco : lecture et verdict', () => {
  it('montre les réponses à tous en même temps, sans jamais dire qui les a jouées', () => {
    const b = bench()
    toReading(b)
    expect(b.view('j2').answers).toEqual([{ cards: null }, { cards: null }, { cards: null }])
    expect(b.act(others(b)[0]!, { type: 'lire', index: 0 })).toBe(false)
    b.act(b.state.master, { type: 'lire', index: 1 })
    for (const id of b.state.ids) {
      const { answers, focus } = b.view(id)
      expect(focus).toBe(1)
      expect(answers[1]).toEqual({ cards: b.state.answers[1]!.cards })
      expect(answers[0]).toEqual({ cards: null })
    }
    expect(b.view().waiting).toEqual([b.state.master])
  })

  it('attend que tout soit lu avant de couronner, puis dévoile les auteurs', () => {
    const b = bench()
    const { master } = b.state
    toReading(b)
    b.act(master, { type: 'lire', index: 0 })
    expect(b.act(master, { type: 'couronner', index: 0 })).toBe(false)
    readAll(b)
    expect(b.act(others(b)[0]!, { type: 'couronner', index: 0 })).toBe(false)
    expect(b.act(master, { type: 'couronner', index: 9 })).toBe(false)
    b.act(master, { type: 'couronner', index: 2 })
    const view = b.view()
    const { author } = b.state.answers[2]!
    expect(view).toMatchObject({ phase: 'verdict', winner: 2, focus: 2, over: false })
    expect(view.answers[2]!.author).toBe(author)
    expect(view.points[author!]).toBe(1)
    expect(view.scores[author!]).toBe(1)
  })

  it('fait tourner le Maître et complète les mains', () => {
    const b = bench()
    const masters = []
    for (let i = 0; i < 4; i++) {
      masters.push(b.state.master)
      const used = { ...b.state.hands }
      toReading(b)
      const { played } = b.state
      readAll(b)
      // Un gagnant différent à chaque fois : la partie continue.
      b.act(b.state.master, { type: 'couronner', index: i % 3 })
      if (b.view().over) break
      // Le prochain Maître peut lancer sa manche lui-même.
      expect(b.act(b.view().next, { type: 'suite' })).toBe(true)
      for (const id of b.state.ids) {
        expect(b.state.hands[id]).toHaveLength(7)
        for (const card of played[id] ?? []) expect(b.state.hands[id]).not.toContain(card)
        expect(used[id]).toHaveLength(7)
      }
    }
    expect(new Set(masters).size).toBe(masters.length)
  })

  it('s’arrête dès que quelqu’un atteint le score visé', () => {
    const b = bench({ goal: 3 })
    let guard = 0
    while (b.view().phase !== 'fin' && guard++ < 20) win(b, 'j2')
    const end = b.view()
    expect(end.phase).toBe('fin')
    expect(Math.max(...Object.values(end.points))).toBe(3)
    expect(end.classics).toHaveLength(Object.values(end.points).reduce((sum, n) => sum + n, 0))
    for (const { blue, cards } of end.classics) expect(cards).toHaveLength(holesOf(blue))
  })

  it('le Hasard joue une carte de plus, et ne marque jamais', () => {
    const b = bench({ luck: true })
    toReading(b)
    const index = b.state.answers.findIndex(({ author }) => author === null)
    expect(b.state.answers).toHaveLength(4)
    expect(index).toBeGreaterThanOrEqual(0)
    for (const card of b.state.answers[index]!.cards) {
      expect(Object.values(b.state.hands).flat()).not.toContain(card)
    }
    // Avant le verdict, rien ne le distingue des autres.
    readAll(b)
    for (const answer of b.view().answers) expect(Object.keys(answer)).toEqual(['cards'])
    b.act(b.state.master, { type: 'couronner', index })
    expect(b.view().answers[index]!.author).toBeNull()
    expect(Object.values(b.view().points).every((n) => n === 0)).toBe(true)
  })

  it('si le Maître disparaît, le sort tranche entre les joueurs', () => {
    for (let seed = 1; seed < 12; seed++) {
      const b = bench({ luck: true }, 3, 'online', seed)
      toReading(b)
      expect(b.act(others(b).find((id) => id !== 'j1')!, { type: 'force' })).toBe(false)
      b.host({ type: 'force' })
      expect(b.view().phase).toBe('verdict')
      expect(b.state.answers[b.state.winner!]!.author).not.toBeNull()
    }
  })
})

describe('Blanc-Manger Coco : ambiance', () => {
  const drawn = (ambiance: CocoConfig['ambiance'], seed: number) => {
    const b = bench({ ambiance, goal: 9, hand: 10 }, 8, 'online', seed)
    const cards = new Set<string>()
    for (let i = 0; i < 12; i++) {
      cards.add(b.state.blue)
      for (const card of Object.values(b.state.hands).flat()) cards.add(card)
      win(b, `j${(i % 8) + 1}`)
    }
    return [...cards].map((card) => moodOf.get(card))
  }

  it('sans le pack 18+, aucune carte coquine ne sort', () => {
    for (const seed of [1, 2, 3]) expect(drawn('fun', seed)).not.toContain('hot')
  })

  it('avec le pack 18+, enfants, famille et animaux quittent le paquet', () => {
    for (const ambiance of ['melange', 'hot'] as const) {
      const moods = drawn(ambiance, 1)
      expect(moods).toContain('hot')
      expect(moods).not.toContain('sage')
    }
  })
})

describe('Blanc-Manger Coco : un seul téléphone', () => {
  it('le Maître lit, chacun choisit en secret, puis la table lit les réponses', () => {
    const b = bench({ seconds: 0 }, 3, 'local')
    expect(b.view()).toMatchObject({ phase: 'annonce', skippable: true })
    expect(b.match.handoff()).toBeNull()
    b.act(null, { type: 'annoncer' })
    for (const id of others(b)) {
      expect(b.match.handoff()?.to).toBe(id)
      expect(play(b, id)).toBe(true)
    }
    expect(b.match.handoff()).toBeNull()
    expect(b.view().phase).toBe('lecture')
    readAll(b, null)
    expect(b.act(null, { type: 'couronner', index: 1 })).toBe(true)
    b.act(null, { type: 'suite' })
    expect(b.view()).toMatchObject({ phase: 'annonce', turn: 1 })
  })

  it('le chrono part quand on prend le téléphone', () => {
    const b = bench({ seconds: 60 }, 3, 'local')
    b.act(null, { type: 'annoncer' })
    b.wait(200_000)
    const [first, second] = others(b)
    expect(b.match.handoff()?.to).toBe(first)
    b.act(first!, { type: 'taken' })
    b.wait(62_000)
    expect(b.state.played[first!]).toBeDefined()
    expect(b.match.handoff()?.to).toBe(second)
    expect(b.view().endsAt).toBeNull()
  })
})

describe('Blanc-Manger Coco : solidité', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8])('survit à une table indisciplinée (tirage %i)', (seed) => {
    const local = seed % 2 === 0
    const count = 2 + seed
    const b = bench(
      { luck: seed % 3 === 0, ambiance: (['fun', 'melange', 'hot'] as const)[seed % 3]!, goal: 2 },
      count,
      local ? 'local' : 'online',
      seed,
    )
    let guard = 0
    while (b.view().phase !== 'fin' && guard++ < 5_000) {
      // Une fois sur deux, la personne attendue ; sinon n'importe qui.
      const someone = b.state.ids[Math.floor(b.rng() * count)]!
      const online = b.rng() < 0.5 ? (b.view().waiting[0] ?? someone) : someone
      const by = b.match.handoff()?.to ?? (local ? null : online)
      const index = Math.floor(b.rng() * (count + 1))
      const hand = by === null ? [] : b.state.hands[by]!
      const actions: CocoAction[] = [
        { type: 'jouer', cards: hand.slice(index % 5, (index % 5) + holesOf(b.state.blue)) },
        { type: 'lire', index },
        { type: 'couronner', index },
        { type: 'annoncer' },
        { type: 'reprendre' },
        { type: 'echanger' },
        { type: 'passer' },
        { type: 'suite' },
      ]
      b.act(by, actions[Math.floor(b.rng() * actions.length)]!, b.rng() < 0.2)
      if (b.rng() < 0.05) b.wait(5_000)
      for (const id of b.state.ids) expect(b.state.hands[id]).toHaveLength(7)
      expect(new Set(Object.values(b.state.hands).flat()).size).toBe(count * 7)
    }
    expect(b.view().phase).toBe('fin')
  })
})
