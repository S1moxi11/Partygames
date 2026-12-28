import { describe, expect, it } from 'vitest'
import { Bench, makePlayers } from '../testing'
import { engine, type InsightConfig, type InsightView } from './engine'
import { addMoments, type Journal } from './journal'
import {
  bestDuo,
  highlightsOf,
  momentsOf,
  pointedMoment,
  recapOf,
  tellMoment,
  toldMoment,
  type Moment,
} from './souvenir'

const CONFIG: InsightConfig = {
  moods: ['chill', 'fun'],
  formats: ['auteurs', 'cible', 'portrait', 'qui'],
  count: 8,
  seconds: 0,
}
const COUNT = 4
const players = makePlayers(COUNT)

/** Joue une partie entière. Chaque téléphone tient son journal, comme en vrai. */
function play() {
  const b = new Bench(engine, { players, config: CONFIG, seed: 5 })
  const ids = players.map(({ id }) => id)
  const journals: Record<string, Journal | null> = {}
  const leaks: string[] = []
  for (let i = 0; i < 400 && b.state.phase !== 'fin'; i++) {
    const { phase, index, questions, cards, shown, answers } = b.state
    const { format, target } = questions[index]!
    for (const id of ids) {
      const view = b.view(id)
      const moments = momentsOf(view, COUNT)
      if (phase !== 'revele' && moments.length > 0) leaks.push(phase)
      // Une carte pas encore retournée ne doit pas se retrouver dans le journal.
      if (format === 'auteurs') {
        const hidden = cards.slice(shown).map((author) => answers[author])
        if (moments.some(({ text }) => hidden.includes(text!))) leaks.push(`carte de ${id}`)
      }
      if (moments.length > 0) journals[id] = addMoments(journals[id] ?? null, 'ABCD/1', moments)
    }
    if (phase === 'question') {
      for (const id of ids) {
        if (format === 'qui') b.act(id, { type: 'voter', target: 'j2' })
        else if (format === 'cible') b.act(id, { type: 'ecrire', text: id === 'j4' ? 'autre chose' : 'la raclette', done: true })
        else if (id !== target || format === 'auteurs') b.act(id, { type: 'ecrire', text: `${id} à la question ${index}`, done: true })
      }
    } else if (phase === 'devine') {
      // j1 reconnaît tout le monde, les autres personne.
      for (const id of ids) {
        const guesses = Object.fromEntries(
          cards.flatMap((author, card) => (id === 'j1' && author !== id ? [[card, author]] : [])),
        )
        b.act(id, { type: 'associer', guesses, done: true })
      }
    } else if (phase === 'juge') {
      const { right } = b.state
      b.act(target, format === 'cible' ? { type: 'juger', right } : { type: 'elire', card: 0 })
    } else b.host({ type: 'suite' })
  }
  return { b, journals, leaks }
}

const moment = (patch: Partial<Moment>): Moment => ({
  index: 0,
  question: 'Q',
  format: 'cible',
  text: 'R',
  who: ['j1'],
  about: null,
  found: [],
  tries: 3,
  ...patch,
})

describe('journal des révélations', () => {
  const { b, journals, leaks } = play()

  it('ne note rien avant que ce soit montré à tous', () => {
    expect(b.state.phase).toBe('fin')
    expect(leaks).toEqual([])
  })

  it('note la même chose sur chaque téléphone, sans rien demander à l’hôte', () => {
    const [first, ...others] = Object.values(journals)
    expect(others).toHaveLength(COUNT - 1)
    for (const journal of others) expect(journal).toEqual(first)
    expect(new Set(first!.moments.map(({ index }) => index)).size).toBe(CONFIG.count)
    // La vue finale n'a pas grossi pour autant.
    expect(Object.keys(b.view('j1')).sort()).toEqual(
      [
        'phase', 'waiting', 'scores', 'round', 'index', 'total', 'question', 'endsAt', 'seconds',
        'active', 'answer', 'done', 'vote', 'guesses', 'cards', 'shown', 'best', 'truth', 'bets',
        'result', 'gained', 'awards', 'quotes',
      ].sort(),
    )
  })

  it('repart de zéro pour une autre partie, et ne double pas une question', () => {
    const one = addMoments(null, 'ABCD/1', [moment({ index: 0 }), moment({ index: 0, text: 'S' })])
    const again = addMoments(one, 'ABCD/1', [moment({ index: 0, text: 'T' })])
    expect(again.moments.map(({ text }) => text)).toEqual(['T'])
    expect(addMoments(again, 'ABCD/1', [moment({ index: 1 })]).moments).toHaveLength(2)
    expect(addMoments(again, 'ABCD/2', [moment({ index: 1 })]).moments).toHaveLength(1)
  })

  it('dit qui a deviné qui', () => {
    const { moments } = journals.j3!
    const authors = moments.filter(({ format }) => format === 'auteurs')
    expect(authors.filter(({ who }) => who[0] !== 'j1').every(({ found }) => found?.join() === 'j1')).toBe(true)
    const recap = recapOf(b.view('j3'), players, moments)!
    expect(recap.revelations.length).toBeGreaterThan(2)
    expect(recap.revelations.length).toBeLessThanOrEqual(4)
    expect(recap.standings).toHaveLength(COUNT)
    expect(recap.standings[0]!.rank).toBe(1)
  })

  it('n’exporte rien avant la fin', () => {
    const early = new Bench(engine, { players, config: CONFIG })
    expect(recapOf(early.view('j1'), players, [])).toBeNull()
  })

  it('se contente des portraits de la vue finale si le téléphone n’a rien vu passer', () => {
    const view = b.view('j1')
    expect(view.quotes.length).toBeGreaterThan(0)
    const recap = recapOf(view, players)!
    expect(recap.revelations.map(({ answer }) => answer).sort()).toEqual(
      view.quotes.map(({ text }) => text).sort(),
    )
    // Et rien n'apparaît deux fois quand il a tout vu.
    const answers = recapOf(view, players, journals.j1!.moments)!.revelations.map(({ question }) => question)
    expect(new Set(answers).size).toBe(answers.length)
  })
})

describe('choix des moments', () => {
  it('préfère les extrêmes, une fois par question, dans l’ordre de la partie', () => {
    const list = [
      moment({ index: 3, question: 'D', found: [] }),
      moment({ index: 0, question: 'A', found: ['j2'], format: 'auteurs', tries: 2 }),
      moment({ index: 1, question: 'B', found: ['j2', 'j3', 'j4'], format: 'auteurs' }),
      moment({ index: 1, question: 'B', found: ['j2'], format: 'auteurs' }),
      moment({ index: 2, question: 'C', format: 'portrait', found: null, tries: 0 }),
    ]
    expect(highlightsOf(list, 3).map(({ question }) => question)).toEqual(['B', 'C', 'D'])
    expect(highlightsOf([], 3)).toEqual([])
  })

  it('varie les épreuves avant de compléter', () => {
    const list = [0, 1, 2, 3].map((index) => moment({ index, question: `cible ${index}` }))
    const mixed = [...list, moment({ index: 4, question: 'qui', format: 'qui', text: null, found: ['j2'], tries: 3 })]
    expect(highlightsOf(mixed, 4).map(({ index }) => index)).toContain(4)
    expect(highlightsOf(list, 4)).toHaveLength(4)
  })

  it('ne couronne un duo que s’il se détache', () => {
    const hit = (reader: string, read: string) => moment({ who: [read], found: [reader] })
    expect(bestDuo([hit('j1', 'j2')])).toBeNull()
    expect(bestDuo([hit('j1', 'j2'), hit('j1', 'j2'), hit('j3', 'j2')])).toEqual({ reader: 'j1', read: 'j2', hits: 2 })
    expect(bestDuo([hit('j1', 'j2'), hit('j1', 'j2'), hit('j2', 'j1'), hit('j2', 'j1')])).toBeNull()
  })

  it('raconte chaque cas sans faute d’accord', () => {
    const told = (patch: Partial<Moment>) => tellMoment(moment(patch), players).caption
    expect(told({ found: ['j2'] })).toBe('Joueur 2 a deviné Joueur 1')
    expect(told({ found: ['j2', 'j3'], tries: 4 })).toBe('Joueur 2 et Joueur 3 ont deviné Joueur 1')
    expect(told({ found: ['j2', 'j3', 'j4'] })).toBe('Tout le monde a deviné Joueur 1')
    expect(told({ found: [] })).toBe('Personne n’a deviné Joueur 1')
    expect(told({ found: null, tries: 0 })).toBe('Signé Joueur 1')
    expect(told({ format: 'portrait', found: null, tries: 0, about: 'j3' })).toBe('Signé Joueur 1, le choix de Joueur 3')
    const chosen = { format: 'qui', text: null, who: ['j1', 'j2'] } as const
    expect(tellMoment(moment({ ...chosen, who: ['j1', 'j2'], found: ['j3', 'j4'], tries: 4 }), players)).toMatchObject({
      answer: 'Joueur 1 et Joueur 2',
      caption: '2 voix sur 4',
    })
    expect(told({ format: 'qui', text: null, found: ['j1', 'j2'], tries: 2 })).toBe('À l’unanimité')
    expect(told({ format: 'qui', text: null, found: null, tries: 0 })).toBe('La tablée a tranché')
  })
})

describe('sur un seul téléphone', () => {
  const view = (patch: Partial<InsightView>) =>
    ({ index: 2, question: { text: 'Q', mood: 'fun', format: 'cible', target: 'j1' }, truth: null, ...patch }) as InsightView

  it('note ce que la tablée a dit, et rien si la réponse est encore cachée', () => {
    expect(toldMoment(view({ truth: 'la mer' }), ['j2'], 3)).toMatchObject([{ text: 'la mer', who: ['j1'], found: ['j2'], tries: 2 }])
    expect(toldMoment(view({}), ['j2'], 3)).toEqual([])
    expect(pointedMoment(view({}), [])).toEqual([])
    expect(pointedMoment(view({}), ['j3'])).toMatchObject([{ text: null, who: ['j3'], found: null, about: null }])
  })

  it('ne prétend pas savoir qui a reconnu une réponse devinée à voix haute', () => {
    const cards = [{ text: 'ici', mine: false, author: 'j2', found: [] }]
    const question = { text: 'Q', mood: 'fun', format: 'auteurs', target: null } as const
    expect(momentsOf(view({ phase: 'revele', question, cards }), 3, true)[0]!.found).toBeNull()
    expect(momentsOf(view({ phase: 'revele', question, cards }), 3)[0]!.found).toEqual([])
  })
})
