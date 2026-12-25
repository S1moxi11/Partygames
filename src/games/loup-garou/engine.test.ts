import { describe, expect, it } from 'vitest'
import { pick } from '@/core/random'
import { Bench, makePlayers } from '../testing'
import {
  buildDeck,
  engine,
  maxWolves,
  SPECIALS,
  winningCamps,
  type LoupGarouConfig,
  type Role,
} from './engine'

const config: LoupGarouConfig = {
  wolves: 2,
  specials: ['voyante', 'voleur', 'insomniaque', 'tanneur'],
  minutes: 3,
  secretVote: true,
}

/** Distribue des cartes choisies, pour écrire des scénarios précis. */
function deal(roles: Role[], center: Role[], patch: Partial<LoupGarouConfig> = {}) {
  const b = new Bench(engine, {
    players: makePlayers(roles.length),
    config: { ...config, ...patch },
  })
  const seats = b.state.seats.map((seat, i) => ({ ...seat, first: roles[i]!, last: roles[i]! }))
  b.match.data = { ...b.match.data, state: { ...b.state, seats, center } as never }
  return b
}
type B = ReturnType<typeof deal>

const sleep = (b: B) => {
  for (const { id } of b.state.seats) b.act(id, { type: 'dormir' })
}
const wake = (b: B) => {
  for (const { id } of b.state.seats) b.act(id, { type: 'reveille' })
}
const seat = (id: string, last: Role) => ({ id, last })

describe('Loup-Garou Express', () => {
  it('compose un paquet de la bonne taille', () => {
    for (let n = 3; n <= 12; n++) {
      const deck = buildDeck({ ...config, wolves: maxWolves(n, SPECIALS.length) }, n)
      expect(deck).toHaveLength(n + 3)
      for (const role of SPECIALS) expect(deck).toContain(role)
    }
  })

  it('présente les loups entre eux et laisse le loup seul regarder le centre', () => {
    const b = deal(['loup', 'loup', 'villageois'], ['voyante', 'voleur', 'insomniaque'])
    expect(b.view('j1').mine).toMatchObject({ role: 'loup', pack: ['j2'], peeks: 0 })
    expect(b.act('j1', { type: 'centre', index: 0 })).toBe(false)

    const alone = deal(['loup', 'villageois', 'villageois'], ['loup', 'voleur', 'insomniaque'])
    expect(alone.view('j1').mine).toMatchObject({ pack: [], peeks: 1 })
    alone.act('j1', { type: 'centre', index: 1 })
    expect(alone.view('j1').mine?.center).toEqual([{ index: 1, role: 'voleur' }])
    expect(alone.act('j1', { type: 'centre', index: 2 })).toBe(false)
  })

  it('laisse la voyante voir un joueur ou deux cartes du centre, pas les deux', () => {
    const b = deal(['voyante', 'loup', 'villageois'], ['loup', 'voleur', 'tanneur'])
    b.act('j1', { type: 'espionner', target: 'j2' })
    expect(b.view('j1').mine?.spied).toEqual({ id: 'j2', role: 'loup' })
    expect(b.act('j1', { type: 'centre', index: 0 })).toBe(false)
    expect(b.act('j1', { type: 'espionner', target: 'j3' })).toBe(false)

    const c = deal(['voyante', 'loup', 'villageois'], ['loup', 'voleur', 'tanneur'])
    c.act('j1', { type: 'centre', index: 0 })
    c.act('j1', { type: 'centre', index: 2 })
    expect(c.act('j1', { type: 'centre', index: 1 })).toBe(false)
    expect(c.act('j1', { type: 'espionner', target: 'j2' })).toBe(false)
    expect(c.view('j1').mine?.center.map((card) => card.role)).toEqual(['loup', 'tanneur'])
  })

  it('résout le vol après la voyante et avant l’insomniaque', () => {
    const b = deal(['voyante', 'voleur', 'insomniaque', 'loup'], ['loup', 'tanneur', 'villageois'])
    b.act('j2', { type: 'voler', target: 'j3' })
    expect(b.view('j2').mine?.stole).toEqual({ id: 'j3', role: 'insomniaque' })
    // La voyante joue après, dans l'ordre des téléphones, mais voit la carte du coucher.
    b.act('j1', { type: 'espionner', target: 'j3' })
    expect(b.view('j1').mine?.spied?.role).toBe('insomniaque')
    sleep(b)
    expect(b.state.phase).toBe('aube')
    expect(b.view('j3').dawn?.role).toBe('voleur')
    // Le voleur a pris la carte de l'insomniaque, mais ne se réveille pas à sa place.
    expect(b.view('j2').dawn?.role).toBeNull()
    expect(b.view('j4').dawn?.role).toBeNull()
  })

  it('transforme le voleur en loup s’il vole un loup', () => {
    const b = deal(['voleur', 'loup', 'villageois', 'villageois'], ['loup', 'tanneur', 'voyante'])
    b.act('j1', { type: 'voler', target: 'j2' })
    sleep(b)
    wake(b)
    b.host({ type: 'voter-maintenant' })
    for (const id of ['j2', 'j3', 'j4']) b.act(id, { type: 'vote', target: 'j1' })
    b.act('j1', { type: 'vote', target: 'j2' })
    expect(b.state.dead).toEqual(['j1'])
    expect(b.state.camps).toEqual(['village'])
    expect(Object.keys(b.state.gained).toSorted()).toEqual(['j2', 'j3', 'j4'])
    expect(b.view().result?.thief).toEqual({ id: 'j1', target: 'j2' })
  })

  it('applique les conditions de victoire', () => {
    const village = [seat('a', 'loup'), seat('b', 'villageois'), seat('c', 'tanneur')]
    expect(winningCamps(village, ['a'])).toEqual(['village'])
    expect(winningCamps(village, ['b'])).toEqual(['loups'])
    expect(winningCamps(village, [])).toEqual(['loups'])
    expect(winningCamps(village, ['c'])).toEqual(['tanneur'])
    expect(winningCamps(village, ['a', 'c'])).toEqual(['tanneur', 'village'])
    const calm = [seat('a', 'voyante'), seat('b', 'villageois'), seat('c', 'voleur')]
    expect(winningCamps(calm, [])).toEqual(['village'])
    expect(winningCamps(calm, ['b'])).toEqual([])
  })

  it('n’élimine personne si chacun reçoit une seule voix', () => {
    const b = deal(['loup', 'villageois', 'villageois'], ['loup', 'tanneur', 'voyante'])
    sleep(b)
    wake(b)
    b.host({ type: 'voter-maintenant' })
    b.act('j1', { type: 'vote', target: 'j2' })
    b.act('j2', { type: 'vote', target: 'j3' })
    b.act('j3', { type: 'vote', target: 'j1' })
    expect(b.state.dead).toEqual([])
    expect(b.state.camps).toEqual(['loups'])
  })

  it('ne laisse filtrer aucun rôle avant la fin', () => {
    const b = deal(['loup', 'voyante', 'villageois'], ['loup', 'tanneur', 'voleur'])
    const spectator = b.view(null)
    expect(spectator.mine).toBeNull()
    expect(spectator.result).toBeNull()
    expect(b.view('j3').mine).toMatchObject({ role: 'villageois', pack: [], center: [] })
    expect(b.view('j3').mine?.dream).toBeTruthy()
    sleep(b)
    expect(JSON.stringify(b.view('j2').dawn)).not.toContain('loup"')
  })

  it('saute le réveil quand il n’y a pas d’insomniaque et vote à la fin du débat', () => {
    const b = deal(['loup', 'loup', 'villageois'], ['voyante', 'villageois', 'villageois'], {
      specials: ['voyante'],
    })
    sleep(b)
    expect(b.state.phase).toBe('debat')
    b.wait(180_000)
    expect(b.state.phase).toBe('vote')
  })

  it('en 1 téléphone, fait deux tours de table puis accepte un vote à main levée', () => {
    const b = new Bench(engine, {
      players: makePlayers(4),
      config: { ...config, secretVote: false },
      mode: 'local',
    })
    const why: string[] = []
    while (b.match.handoff()) {
      const { to, why: reason } = b.match.handoff()!
      why.push(reason)
      b.act(to, b.state.phase === 'nuit' ? { type: 'dormir' } : { type: 'reveille' })
    }
    expect(why.filter((text) => text === 'Découvre ta carte')).toHaveLength(4)
    expect(why.filter((text) => text === 'Ouvre un œil')).toHaveLength(4)
    b.act(null, { type: 'voter-maintenant' })
    expect(b.match.handoff()).toBeNull()
    b.act(null, { type: 'condamner', targets: ['j2'] })
    expect(b.state.phase).toBe('fin')
  })

  it('se termine proprement quelle que soit la nuit', () => {
    for (let seed = 0; seed < 200; seed++) {
      const count = 3 + (seed % 10)
      const b = new Bench(engine, {
        players: makePlayers(count),
        config: { ...config, wolves: Math.min(2 + (seed % 2), maxWolves(count, 4)) },
        seed,
      })
      const ids = b.state.seats.map(({ id }) => id)
      for (const id of ids) {
        const target = pick(b.rng, ids)
        b.act(id, { type: 'espionner', target })
        b.act(id, { type: 'voler', target })
        b.act(id, { type: 'centre', index: Math.floor(b.rng() * 3) })
      }
      const before = b.state.seats.map(({ first }) => first).toSorted()
      sleep(b)
      expect(b.state.seats.map(({ last }) => last).toSorted()).toEqual(before)
      wake(b)
      b.host({ type: 'voter-maintenant' })
      for (const id of ids) {
        b.act(id, { type: 'vote', target: pick(b.rng, ids.filter((other) => other !== id)) })
      }
      expect(b.state.phase).toBe('fin')
      expect(b.view().result?.epilogue).toBeTruthy()
    }
  })
})
