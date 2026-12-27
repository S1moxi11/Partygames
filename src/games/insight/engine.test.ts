import { describe, expect, it } from 'vitest'
import { Bench, makePlayers } from '@/games/testing'
import {
  ANSWER_MAX,
  CARDS_MAX,
  engine,
  playable,
  type Format,
  type InsightAction,
  type InsightConfig,
} from './engine'

const CONFIG: InsightConfig = {
  moods: ['chill', 'fun'],
  formats: ['auteurs'],
  count: 3,
  seconds: 0,
}

const bench = (patch: Partial<InsightConfig> = {}, count = 4, mode: 'online' | 'local' = 'online', seed = 1) =>
  new Bench(engine, { players: makePlayers(count), config: { ...CONFIG, ...patch }, mode, seed })

const write = (b: ReturnType<typeof bench>, answers: Record<string, string>) => {
  for (const [id, text] of Object.entries(answers)) b.act(id, { type: 'ecrire', text, done: true })
}

describe('Insight : tirage', () => {
  it('fait alterner les épreuves, et le projecteur tourne', () => {
    const b = bench({ formats: ['auteurs', 'cible', 'portrait', 'qui'], count: 12 }, 3)
    const { questions } = b.state
    expect(questions).toHaveLength(12)
    for (const format of ['auteurs', 'cible', 'portrait', 'qui'] as Format[]) {
      expect(questions.filter((q) => q.format === format)).toHaveLength(3)
    }
    const targets = questions.flatMap(({ target }) => target ?? [])
    expect(targets).toHaveLength(6)
    for (const id of ['j1', 'j2', 'j3']) expect(targets.filter((t) => t === id)).toHaveLength(2)
  })

  it('glisse le prénom dans la question d’un portrait', () => {
    const b = bench({ formats: ['portrait'], count: 6 })
    for (const { text, target } of b.state.questions) {
      expect(text).not.toContain('{nom}')
      expect(text).toContain(`Joueur ${target!.slice(1)}`)
    }
  })

  it('respecte les ambiances choisies', () => {
    const b = bench({ moods: ['profond'], formats: ['auteurs', 'qui'], count: 10 })
    expect(new Set(b.state.questions.map(({ mood }) => mood))).toEqual(new Set(['profond']))
  })

  it('à deux, seule la question « Devine sa réponse » a du sens', () => {
    expect(playable({ ...CONFIG, formats: ['auteurs', 'qui'] }, 2)).toEqual(['cible'])
    expect(playable({ ...CONFIG, formats: ['auteurs', 'cible', 'qui'] }, 5)).toEqual([
      'auteurs',
      'cible',
      'qui',
    ])
  })
})

describe('Insight : qui a écrit ça ?', () => {
  it('étale les réponses sans leurs auteurs, puis compte les bonnes associations', () => {
    const b = bench()
    write(b, { j1: 'les frites', j2: 'le fromage', j3: 'la pizza' })
    expect(b.view().waiting).toEqual(['j4'])
    write(b, { j4: 'les sushis' })

    const view = b.view('j1')
    expect(view.phase).toBe('devine')
    expect(view.cards.map(({ text }) => text).sort()).toEqual([
      'la pizza',
      'le fromage',
      'les frites',
      'les sushis',
    ])
    expect(view.cards.every(({ author }) => author === null)).toBe(true)
    expect(view.cards.filter(({ mine }) => mine).map(({ text }) => text)).toEqual(['les frites'])
    expect(JSON.stringify(b.view())).not.toMatch(/"author":"j/)

    const { cards } = b.state
    const truth = Object.fromEntries(cards.map((author, card) => [card, author]))
    // j1 a tout bon. Sa propre carte et une case inventée sont ignorées.
    b.act('j1', { type: 'associer', guesses: { ...truth, 9: 'j2' }, done: true })
    expect(Object.keys(b.state.guesses.j1!)).toHaveLength(3)
    // j2 met j3 partout : une seule bonne réponse.
    b.act('j2', { type: 'associer', guesses: { 0: 'j3', 1: 'j3', 2: 'j3', 3: 'j3' }, done: true })
    b.act('j3', { type: 'associer', guesses: {}, done: true })
    expect(b.view().phase).toBe('devine')
    b.host({ type: 'force' })

    expect(b.view().phase).toBe('revele')
    expect(b.view().gained).toEqual({})
    for (let shown = 1; shown <= 4; shown++) {
      b.host({ type: 'suite' })
      expect(b.view().cards.filter(({ author }) => author)).toHaveLength(shown)
    }
    expect(b.view().gained).toEqual({ j1: 3, j2: 1, j3: 0 })
    const third = b.view().cards.find(({ author }) => author === 'j3')!
    expect(third.found).toEqual(['j1', 'j2'])
    b.host({ type: 'suite' })
    expect(b.view()).toMatchObject({ phase: 'question', index: 1, scores: { j1: 3, j2: 1 } })
  })

  it('accepte l’un ou l’autre auteur de deux réponses identiques', () => {
    const b = bench({}, 3)
    write(b, { j1: 'Dormir', j2: 'dormir !', j3: 'Manger' })
    const card = b.state.cards.indexOf('j1')
    b.act('j3', { type: 'associer', guesses: { [card]: 'j2' }, done: true })
    b.host({ type: 'force' })
    expect(b.state.gained.j3).toBe(1)
  })

  it('ne montre que quelques réponses à la fois, chacun son tour', () => {
    const b = bench({ count: 4 }, 10)
    const times: Record<string, number> = {}
    for (let i = 0; i < 4; i++) {
      write(b, Object.fromEntries(b.state.ids.map((id) => [id, `réponse ${id}`])))
      expect(b.state.cards).toHaveLength(CARDS_MAX)
      for (const id of b.state.cards) times[id] = (times[id] ?? 0) + 1
      b.host({ type: 'force' })
      for (let k = 0; k <= CARDS_MAX; k++) b.host({ type: 'suite' })
    }
    const counts = b.state.ids.map((id) => times[id] ?? 0)
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1)
    expect(b.view().phase).toBe('fin')
  })

  it('garde les brouillons quand le temps est écoulé', () => {
    const b = bench({ seconds: 45 }, 3)
    b.act('j1', { type: 'ecrire', text: 'presque fini', done: false })
    b.act('j2', { type: 'ecrire', text: 'prêt', done: true })
    b.wait(46_000)
    expect(b.view().phase).toBe('question')
    b.wait(1_000)
    expect(b.view().phase).toBe('devine')
    expect(b.state.cards).toHaveLength(2)
    b.wait(47_000)
    expect(b.view().phase).toBe('revele')
  })

  it('saute la question quand presque personne ne répond', () => {
    const b = bench()
    write(b, { j2: 'seul au monde' })
    b.host({ type: 'force' })
    expect(b.view()).toMatchObject({ phase: 'question', index: 1 })
  })
})

describe('Insight : devine sa réponse', () => {
  const start = () => {
    const b = bench({ formats: ['cible'] })
    const target = b.view().question.target!
    const others = b.state.ids.filter((id) => id !== target)
    return { b, target, others }
  }

  it('la personne visée tranche, à partir d’un rapprochement automatique', () => {
    const { b, target, others } = start()
    const [close, wrong, funny] = others as [string, string, string]
    write(b, { [target]: 'La pizza', [close]: 'les pizzas', [wrong]: 'le sport', [funny]: 'un truc italien' })

    expect(b.view(target)).toMatchObject({ phase: 'juge', active: true, truth: 'La pizza' })
    const seen = (viewer: string | null) => b.view(viewer).bets.filter(({ right }) => right)
    expect(seen(target).map(({ player }) => player)).toEqual([close])
    // Les autres voient les paris, mais ni la vérité ni ce qui s'en approche.
    expect(b.view(wrong).truth).toBeNull()
    expect(b.view(wrong).bets).toHaveLength(3)
    expect(seen(wrong)).toEqual([])

    expect(b.act(wrong, { type: 'juger', right: [wrong] })).toBe(false)
    b.act(target, { type: 'juger', right: [close, funny, target] })
    expect(b.view(wrong)).toMatchObject({
      phase: 'revele',
      truth: 'La pizza',
      gained: { [close]: 2, [funny]: 2, [target]: 1 },
    })
  })

  it('s’en remet au rapprochement automatique si la personne a disparu', () => {
    const { b, target, others } = start()
    write(b, { [target]: 'dormir', [others[0]!]: 'dormir', [others[1]!]: 'manger', [others[2]!]: 'lire' })
    b.host({ type: 'force' })
    expect(b.view().gained).toEqual({ [others[0]!]: 2, [target]: 1 })
  })

  it('sans réponse de sa part, la question est perdue', () => {
    const { b, others } = start()
    write(b, { [others[0]!]: 'aucune idée' })
    b.host({ type: 'force' })
    expect(b.view().index).toBe(1)
  })
})

describe('Insight : portrait et désignation', () => {
  it('le modèle n’écrit pas : il choisit une réponse anonyme', () => {
    const b = bench({ formats: ['portrait'], count: 1 })
    const target = b.view().question.target!
    const others = b.state.ids.filter((id) => id !== target)
    expect(b.view(target).active).toBe(false)
    expect(b.act(target, { type: 'ecrire', text: 'moi', done: true })).toBe(false)
    write(b, Object.fromEntries(others.map((id) => [id, `vu par ${id}`])))

    expect(b.view(target)).toMatchObject({ phase: 'juge', active: true })
    expect(JSON.stringify(b.view(target).cards)).not.toMatch(/"author":"j/)
    expect(b.act(others[0]!, { type: 'elire', card: 0 })).toBe(false)
    expect(b.act(target, { type: 'elire', card: 7 })).toBe(false)
    b.act(target, { type: 'elire', card: 1 })

    const author = b.state.cards[1]!
    expect(b.view()).toMatchObject({ phase: 'revele', best: 1, gained: { [author]: 2 } })
    b.host({ type: 'suite' })
    const end = b.view()
    expect(end.phase).toBe('fin')
    expect(end.quotes).toEqual([
      { question: b.state.questions[0]!.text, text: `vu par ${author}`, author, about: target },
    ])
    expect(end.awards).toContainEqual({ kind: 'plume', players: [author], hits: 1, tries: 0 })
  })

  it('récompense ceux qui ont voté comme la majorité', () => {
    const b = bench({ formats: ['qui'], count: 1 })
    b.act('j1', { type: 'voter', target: 'j2' })
    b.act('j2', { type: 'voter', target: 'j2' })
    b.act('j3', { type: 'voter', target: 'j1' })
    expect(b.view('j4').result).toBeNull()
    expect(b.act('j4', { type: 'voter', target: 'inconnu' })).toBe(false)
    b.act('j4', { type: 'voter', target: 'j2' })
    expect(b.view()).toMatchObject({
      phase: 'revele',
      result: { winners: ['j2'], counts: { j1: 1, j2: 3 } },
      gained: { j1: 1, j2: 1, j4: 1 },
    })
  })
})

describe('Insight : un seul téléphone', () => {
  it('passe l’appareil à la personne visée, puis la tablée devine à voix haute', () => {
    const b = bench({ formats: ['cible'], count: 1 }, 3, 'local')
    const target = b.view().question.target!
    expect(b.match.handoff()?.to).toBe(target)
    b.act(target, { type: 'ecrire', text: 'la mer', done: true })
    expect(b.match.handoff()).toBeNull()
    expect(b.view()).toMatchObject({ phase: 'devine', truth: null })
    b.act(null, { type: 'suite' })
    expect(b.view()).toMatchObject({ phase: 'juge', truth: 'la mer' })
    const winner = b.state.ids.find((id) => id !== target)!
    b.act(null, { type: 'juger', right: [winner, target] })
    expect(b.view()).toMatchObject({ phase: 'fin', scores: { [winner]: 2, [target]: 1 } })
  })

  it('un portrait se joue sans passer l’appareil', () => {
    const b = bench({ formats: ['portrait'], count: 1 }, 3, 'local')
    const target = b.view().question.target!
    const other = b.state.ids.find((id) => id !== target)!
    expect(b.match.handoff()).toBeNull()
    b.act(null, { type: 'designer', targets: [other, target] })
    expect(b.view().scores).toMatchObject({ [other]: 2, [target]: 0 })
  })

  it('fait écrire tout le monde pour « Qui a écrit ça ? »', () => {
    const b = bench({ formats: ['auteurs'], count: 1 }, 3, 'local')
    for (const id of ['j1', 'j2', 'j3']) {
      expect(b.match.handoff()?.to).toBe(id)
      b.act(id, { type: 'ecrire', text: `réponse ${id}`, done: true })
    }
    expect(b.view()).toMatchObject({ phase: 'revele', shown: 0 })
    for (let i = 0; i < 4; i++) b.act(null, { type: 'suite' })
    expect(b.view().phase).toBe('fin')
  })
})

describe('Insight : solidité', () => {
  it.each([1, 2, 3, 4, 5, 6])('mène une partie mêlée jusqu’au bout (tirage %i)', (seed) => {
    const count = 2 + seed
    const b = bench(
      { formats: ['auteurs', 'cible', 'portrait', 'qui'], moods: [], count: 10 },
      count,
      seed % 2 ? 'online' : 'local',
      seed,
    )
    const local = seed % 2 === 0
    let guard = 0
    while (b.view().phase !== 'fin' && guard++ < 900) {
      const by = b.match.handoff()?.to ?? (local ? null : b.state.ids[Math.floor(b.rng() * count)]!)
      const other = b.state.ids[Math.floor(b.rng() * count)]!
      const actions: InsightAction[] = [
        { type: 'ecrire', text: 'x'.repeat(200), done: b.rng() < 0.7 },
        { type: 'voter', target: other },
        { type: 'associer', guesses: { 0: other, 1: other, '-1': other }, done: b.rng() < 0.7 },
        { type: 'juger', right: [other] },
        { type: 'elire', card: Math.floor(b.rng() * count) },
        { type: 'designer', targets: [other] },
        { type: 'suite' },
      ]
      b.act(by, actions[Math.floor(b.rng() * actions.length)]!, b.rng() < 0.3)
      if (b.rng() < 0.05) b.host({ type: 'force' })
    }
    const view = b.view()
    expect(view.phase).toBe('fin')
    expect(view.scores).toEqual(b.state.scores)
    for (const { text } of view.quotes) expect(text.length).toBeLessThanOrEqual(ANSWER_MAX)
  })

  it('ignore les actions hors de propos', () => {
    const b = bench()
    expect(b.act('j1', { type: 'suite' })).toBe(false)
    expect(b.act('j1', { type: 'passer' })).toBe(false)
    expect(b.act('intrus', { type: 'ecrire', text: 'coucou', done: true })).toBe(false)
    expect(b.act('j1', { type: 'voter', target: 'j2' })).toBe(false)
    // Une réponse vide ne vaut pas validation.
    b.act('j1', { type: 'ecrire', text: '   ', done: true })
    expect(b.view('j1').done).toBe(false)
  })
})
