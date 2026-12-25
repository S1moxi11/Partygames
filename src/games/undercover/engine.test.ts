import { describe, expect, it } from 'vitest'
import { pick } from '@/core/random'
import { Bench, makePlayers } from '../testing'
import {
  engine,
  maxIntruders,
  suggestedRoles,
  winnerOf,
  type Role,
  type UndercoverConfig,
} from './engine'

const config = (patch: Partial<UndercoverConfig> = {}): UndercoverConfig => ({
  undercovers: 1,
  whites: 1,
  whiteNeverFirst: true,
  secretVote: true,
  debate: 0,
  themes: [],
  ...patch,
})

function bench(count: number, patch: Partial<UndercoverConfig> = {}, seed = 1) {
  return new Bench(engine, { players: makePlayers(count), config: config(patch), seed })
}

type B = ReturnType<typeof bench>

const byRole = (b: B, role: Role) => b.state.seats.filter((seat) => seat.role === role)
const seeAll = (b: B) => b.state.seats.forEach((seat) => b.act(seat.id, { type: 'vu' }))
const speakAll = (b: B) => {
  while (b.state.phase === 'indices') b.act(b.state.order[b.state.speaker]!, { type: 'suivant' })
}
const voteOut = (b: B, target: string) => {
  const voters = b.state.seats.filter((seat) => seat.alive).map((seat) => seat.id)
  const other = voters.find((id) => id !== target)!
  for (const id of voters) b.act(id, { type: 'vote', target: id === target ? other : target })
}

describe('Undercover', () => {
  it('distribue le bon nombre de rôles et le même mot aux civils', () => {
    for (let seed = 0; seed < 40; seed++) {
      const b = bench(7, { undercovers: 2, whites: 1 }, seed)
      expect(byRole(b, 'undercover')).toHaveLength(2)
      expect(byRole(b, 'white')).toHaveLength(1)
      expect(byRole(b, 'white')[0]!.word).toBeNull()
      const civilWords = new Set(byRole(b, 'civil').map((seat) => seat.word))
      expect(civilWords.size).toBe(1)
      expect(byRole(b, 'undercover')[0]!.word).not.toBe([...civilWords][0])
    }
  })

  it('ne laisse jamais Mr. White commencer quand l’option est active', () => {
    for (let seed = 0; seed < 200; seed++) {
      const b = bench(4, { undercovers: 0, whites: 1 }, seed)
      seeAll(b)
      expect(b.state.order[0]).not.toBe(byRole(b, 'white')[0]!.id)
      expect(new Set(b.state.order).size).toBe(4)
    }
  })

  it('ne divulgue aucun secret aux autres joueurs', () => {
    const b = bench(6)
    const undercover = byRole(b, 'undercover')[0]!
    const civil = byRole(b, 'civil')[0]!
    const seen = JSON.stringify(b.view(civil.id))
    expect(seen).toContain(b.state.words.civil)
    expect(seen).not.toContain(b.state.words.undercover)
    expect(b.view(civil.id).seats.every((seat) => seat.role === null)).toBe(true)
    // Un undercover ignore son propre rôle.
    expect(b.view(undercover.id).mine).toEqual({
      white: false,
      word: undercover.word,
      seen: false,
      alive: true,
    })
    const table = JSON.stringify(b.view(null))
    expect(table).not.toContain(b.state.words.civil)
    expect(table).not.toContain(b.state.words.undercover)
  })

  it('fait gagner les civils quand tous les intrus sont éliminés', () => {
    const b = bench(5, { undercovers: 1, whites: 0 })
    seeAll(b)
    speakAll(b)
    const target = byRole(b, 'undercover')[0]!.id
    voteOut(b, target)
    expect(b.state.verdict?.out).toBe(target)
    b.host({ type: 'continuer' })
    expect(b.state.winner).toBe('civils')
    for (const seat of byRole(b, 'civil')) expect(b.state.scores[seat.id]).toBe(2)
    expect(b.state.scores[target]).toBe(0)
  })

  it('offre une dernière chance à Mr. White', () => {
    const b = bench(5)
    seeAll(b)
    speakAll(b)
    const white = byRole(b, 'white')[0]!.id
    voteOut(b, white)
    b.host({ type: 'continuer' })
    expect(b.state.phase).toBe('chance')
    b.act(white, { type: 'deviner', text: b.state.words.civil.toUpperCase() })
    expect(b.state.guess?.correct).toBe(true)
    b.host({ type: 'continuer' })
    expect(b.state.winner).toBe('white')
    expect(b.state.scores[white]).toBe(6)
  })

  it('garde le mot secret et continue si Mr. White se trompe', () => {
    const b = bench(6)
    seeAll(b)
    speakAll(b)
    const white = byRole(b, 'white')[0]!.id
    voteOut(b, white)
    b.host({ type: 'continuer' })
    b.act(white, { type: 'deviner', text: 'zzzz' })
    expect(b.view(white).words).toBeNull()
    b.host({ type: 'continuer' })
    expect(b.state.phase).toBe('indices')
    expect(b.state.turn).toBe(2)
    expect(b.state.order).not.toContain(white)
  })

  it('revote entre ex æquo, puis n’élimine personne en cas de nouvelle égalité', () => {
    const b = bench(4, { whites: 0 })
    seeAll(b)
    speakAll(b)
    const [a, c, d, e] = b.state.seats.map((seat) => seat.id) as [string, string, string, string]
    const split = () => {
      b.act(a, { type: 'vote', target: c })
      b.act(c, { type: 'vote', target: a })
      b.act(d, { type: 'vote', target: a })
      b.act(e, { type: 'vote', target: c })
    }
    split()
    expect(b.state.phase).toBe('vote')
    expect(b.state.runoff?.toSorted()).toEqual([a, c].toSorted())
    expect(b.act(d, { type: 'vote', target: e })).toBe(false)
    split()
    expect(b.state.verdict?.out).toBeNull()
    b.host({ type: 'continuer' })
    expect(b.state.phase).toBe('indices')
  })

  it('refuse les votes illégaux', () => {
    const b = bench(4, { whites: 0 })
    seeAll(b)
    speakAll(b)
    const [a, c] = b.state.seats.map((seat) => seat.id) as [string, string]
    expect(b.act(a, { type: 'vote', target: a })).toBe(false)
    expect(b.act('intrus', { type: 'vote', target: a })).toBe(false)
    expect(b.act(a, { type: 'eliminer', target: c })).toBe(false)
    expect(b.act(c, { type: 'continuer' })).toBe(false)
  })

  it('déclare vainqueurs les intrus face au dernier civil', () => {
    const seat = (role: Role, alive = true) => ({ role, alive })
    expect(winnerOf([seat('civil'), seat('undercover')])).toBe('undercover')
    expect(winnerOf([seat('civil'), seat('white')])).toBe('white')
    expect(winnerOf([seat('civil'), seat('white'), seat('undercover')])).toBe('intrus')
    expect(winnerOf([seat('civil'), seat('civil'), seat('undercover')])).toBeNull()
    expect(winnerOf([seat('civil'), seat('undercover', false)])).toBe('civils')
  })

  it('propose une répartition jouable de 3 à 16 joueurs', () => {
    for (let n = 3; n <= 16; n++) {
      const { undercovers, whites } = suggestedRoles(n)
      expect(undercovers + whites).toBeLessThanOrEqual(maxIntruders(n))
    }
  })

  it('fait passer le téléphone à chacun en mode 1 téléphone', () => {
    const b = new Bench(engine, { players: makePlayers(4), config: config(), mode: 'local' })
    const seen: string[] = []
    while (b.match.handoff()) {
      const { to } = b.match.handoff()!
      seen.push(to)
      b.act(to, { type: 'vu' })
    }
    expect(seen).toEqual(['j1', 'j2', 'j3', 'j4'])
    speakAll(b)
    expect(b.match.handoff()?.why).toBe('Vote en secret')
  })

  it('va toujours jusqu’à une victoire, même avec des votes au hasard', () => {
    for (let seed = 0; seed < 150; seed++) {
      const count = 3 + (seed % 14)
      const roles = suggestedRoles(count)
      const b = bench(count, { ...roles, debate: seed % 2 ? 60 : 0 }, seed)
      for (let step = 0; step < 2000 && b.state.phase !== 'fin'; step++) {
        const { state } = b
        const living = state.seats.filter((seat) => seat.alive).map((seat) => seat.id)
        if (state.phase === 'mots') seeAll(b)
        else if (state.phase === 'indices') speakAll(b)
        else if (state.phase === 'debat') b.wait(61_000)
        else if (state.phase === 'vote') {
          for (const id of living) {
            const targets = (state.runoff ?? living).filter((target) => target !== id)
            if (targets.length) b.act(id, { type: 'vote', target: pick(b.rng, targets) })
          }
          if (b.state.phase === 'vote' && b.view().waiting.length) b.host({ type: 'force' })
        } else if (state.phase === 'chance' && !state.guess) {
          b.act(state.verdict!.out, { type: 'deviner', text: 'au hasard' })
        } else b.host({ type: 'continuer' })
      }
      expect(b.state.phase).toBe('fin')
      expect(b.state.winner).not.toBeNull()
      expect(b.view().words).toEqual(b.state.words)
    }
  })
})
