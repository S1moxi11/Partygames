import { describe, expect, it } from 'vitest'
import { Bench, makePlayers } from '../testing'
import { CATEGORIES, engine, PACKS, SPIN, type PetitBacConfig } from './engine'

const config: PetitBacConfig = {
  categories: ['Prénom', 'Animal', 'Métier'],
  seconds: 90,
  laps: 2,
  hardLetters: false,
  stop: true,
  paper: false,
}

const bench = (patch: Partial<PetitBacConfig> = {}, count = 3, mode: 'online' | 'local' = 'online') =>
  new Bench(engine, { players: makePlayers(count), config: { ...config, ...patch }, mode })
type B = ReturnType<typeof bench>

/** Force une lettre connue pour écrire des réponses prévisibles. */
function begin(b: B, letter = 'M') {
  b.match.data = { ...b.match.data, state: { ...b.state, letter } as never }
  b.wait(SPIN)
}

const total = (b: B) => Object.values(b.state.gained)

describe('Le Petit Bac', () => {
  it('lance l’écriture en même temps pour tous après le tirage', () => {
    const b = bench()
    expect(b.state.phase).toBe('lettre')
    b.wait(SPIN - 100)
    expect(b.state.phase).toBe('lettre')
    b.wait(100)
    expect(b.state.phase).toBe('ecriture')
    expect(b.state.endsAt).toBe(b.now + 90_000)
  })

  it('donne 2 points à une réponse unique, 1 à un doublon, 0 à une réponse fausse', () => {
    const b = bench()
    begin(b)
    b.act('j1', { type: 'rendre', answers: ['Max', 'un Mouton', 'Maçon'] })
    b.act('j2', { type: 'rendre', answers: ['Marie', 'moutons', 'Boulanger'] })
    b.act('j3', { type: 'rendre', answers: ['', 'Mulot', 'Médecin'] })
    expect(b.state.phase).toBe('correction')
    for (let i = 0; i < 3; i++) b.host({ type: 'categorie', delta: 1 })
    expect(b.state.phase).toBe('points')
    expect(b.state.gained).toEqual({ j1: 5, j2: 3, j3: 4 })
  })

  const line = (b: B, id: string) => b.view(id).sheet!.find((item) => item.player === id)!

  /** Une réponse « Mxzr » pour j1, « Zoé » pour j2, rien pour les autres. */
  function review(count: number, mode: 'online' | 'local' = 'online') {
    const b = bench({}, count, mode)
    begin(b)
    if (mode === 'local') b.act(null, { type: 'partir' })
    for (const id of b.state.ids) {
      if (mode === 'local') b.act(id, { type: 'taken' })
      const word = id === 'j1' ? 'Mxzr' : id === 'j2' ? 'Zoé' : ''
      b.act(id, { type: 'rendre', answers: [word, '', ''] })
    }
    expect(b.state.phase).toBe('correction')
    return b
  }

  it('demande la majorité des autres joueurs pour renverser un verdict', () => {
    const b = review(5)
    // La première lettre donne le verdict de départ. Quatre juges : il en faut trois.
    expect(line(b, 'j1')).toMatchObject({ valid: true, needed: 3 })
    expect(line(b, 'j2')).toMatchObject({ valid: false, needed: 3 })
    b.act('j2', { type: 'juger', player: 'j1', ok: false })
    b.act('j3', { type: 'juger', player: 'j1', ok: false })
    expect(line(b, 'j1')).toMatchObject({ valid: true, downs: 2, points: 2 })
    b.act('j4', { type: 'juger', player: 'j1', ok: false })
    expect(line(b, 'j1')).toMatchObject({ valid: false, downs: 3, points: 0 })
    // Un second appui retire son vote.
    b.act('j4', { type: 'juger', player: 'j1', ok: false })
    expect(line(b, 'j1')).toMatchObject({ valid: true, downs: 2 })
    // Et une réponse refusée d'office peut être repêchée.
    for (const id of ['j1', 'j3', 'j5']) b.act(id, { type: 'juger', player: 'j2', ok: true })
    expect(line(b, 'j2')).toMatchObject({ valid: true, ups: 3, points: 2 })
  })

  it('interdit de juger sa propre réponse', () => {
    const b = review(3)
    expect(b.act('j2', { type: 'juger', player: 'j2', ok: true })).toBe(false)
    expect(b.act('j1', { type: 'juger', player: 'j1', ok: false })).toBe(false)
    expect(line(b, 'j2')).toMatchObject({ valid: false, ups: 0, mine: null })
    // Deux juges possibles, donc deux voix : la sienne n'aide pas à les réunir.
    b.act('j1', { type: 'juger', player: 'j2', ok: true })
    expect(line(b, 'j2')).toMatchObject({ valid: false, ups: 1, needed: 2 })
    b.act('j3', { type: 'juger', player: 'j2', ok: true })
    expect(line(b, 'j2').valid).toBe(true)
  })

  it('n’attend pas la voix d’un absent, mais l’écoute s’il revient', () => {
    const b = bench()
    begin(b)
    b.act('j1', { type: 'rendre', answers: ['Mxzr', '', ''] })
    b.act('j2', { type: 'rendre', answers: ['', '', ''] })
    b.host({ type: 'force' })
    expect(line(b, 'j1').needed).toBe(1)
    b.act('j2', { type: 'juger', player: 'j1', ok: false })
    expect(line(b, 'j1').valid).toBe(false)
    b.act('j3', { type: 'juger', player: 'j1', ok: true })
    expect(line(b, 'j1')).toMatchObject({ valid: true, needed: 2, ups: 1, downs: 1 })
  })

  it('laisse la tablée trancher d’une seule voix en 1 téléphone', () => {
    const b = review(4, 'local')
    b.act(null, { type: 'juger', player: 'j1', ok: false })
    expect(b.view(null).sheet![0]).toMatchObject({ valid: false, mine: false })
    b.act(null, { type: 'juger', player: 'j2', ok: true })
    expect(b.view(null).sheet![1]).toMatchObject({ valid: true, mine: true })
  })

  it('laisse dix secondes aux autres quand quelqu’un a tout rempli', () => {
    const b = bench()
    begin(b)
    b.act('j1', { type: 'rendre', answers: ['Max', '', 'Maçon'] })
    expect(b.state.stoppedBy).toBeNull()
    b.act('j2', { type: 'rendre', answers: ['Marie', 'Mouton', 'Maçon'] })
    expect(b.state.stoppedBy).toBe('j2')
    expect(b.state.endsAt).toBe(b.now + 10_000)
    b.act('j3', { type: 'brouillon', answers: ['Milo', 'Mo', ''] })
    b.wait(11_600)
    expect(b.state.phase).toBe('correction')
    expect(b.state.answers.j3).toEqual(['Milo', 'Mo', ''])
  })

  it('garde les réponses secrètes pendant l’écriture', () => {
    const b = bench()
    begin(b)
    b.act('j1', { type: 'brouillon', answers: ['Maurice', '', ''] })
    expect(JSON.stringify(b.view('j2'))).not.toContain('Maurice')
    expect(b.view('j1').mine?.answers[0]).toBe('Maurice')
  })

  it('en 1 téléphone, chacun a son propre chrono', () => {
    const b = bench({}, 3, 'local')
    b.wait(60_000)
    expect(b.state.phase).toBe('lettre')
    b.act(null, { type: 'partir' })
    expect(b.match.handoff()?.to).toBe('j1')
    b.act('j1', { type: 'taken' })
    b.act('j1', { type: 'rendre', answers: ['a', 'b', 'c'] })
    expect(b.state.endsAt).toBeNull()
    expect(b.state.stoppedBy).toBeNull()
    expect(b.match.handoff()?.to).toBe('j2')
    b.act('j2', { type: 'taken' })
    b.act('j2', { type: 'brouillon', answers: ['x', '', ''] })
    b.wait(92_000)
    expect(b.match.handoff()?.to).toBe('j3')
    expect(b.state.answers.j2![0]).toBe('x')
  })

  it('en mode papier, la tablée note directement', () => {
    const b = bench({ paper: true }, 2, 'local')
    b.act(null, { type: 'partir' })
    expect(b.match.handoff()).toBeNull()
    b.wait(92_000)
    expect(b.state.phase).toBe('correction')
    b.act(null, { type: 'noter', player: 'j1', points: 2 })
    expect(b.act(null, { type: 'noter', player: 'j1', points: 7 })).toBe(false)
    b.act(null, { type: 'categorie', delta: 1 })
    b.act(null, { type: 'noter', player: 'j1', points: 1 })
    b.act(null, { type: 'noter', player: 'j2', points: 1 })
    b.act(null, { type: 'categorie', delta: 1 })
    b.act(null, { type: 'categorie', delta: 1 })
    expect(total(b)).toEqual([3, 1])
  })

  it('change de lettre à chaque manche et cumule les points', () => {
    const b = bench({ laps: 5 })
    const letters = new Set<string>()
    while (b.state.phase !== 'fin') {
      letters.add(b.state.letter)
      const word = `${b.state.letter}aaa`
      b.wait(SPIN)
      for (const id of b.state.ids) b.act(id, { type: 'rendre', answers: [word, word, word] })
      for (let i = 0; i < 3; i++) b.host({ type: 'categorie', delta: 1 })
      b.host({ type: 'suite' })
    }
    expect(letters.size).toBe(5)
    expect(b.state.scores).toEqual({ j1: 15, j2: 15, j3: 15 })
  })

  it('propose des lots de catégories existantes', () => {
    for (const pack of PACKS) {
      expect(pack.categories).toHaveLength(6)
      for (const name of pack.categories) expect(CATEGORIES).toContain(name)
    }
  })
})
