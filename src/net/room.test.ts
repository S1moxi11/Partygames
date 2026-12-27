import { describe, expect, it, vi } from 'vitest'
import type { ActionCtx, BaseView, CommonAction, Player } from '@/core/engine'
import { memoryDeck } from '@/core/deck'
import { AVATARS, COLORS, type Profile } from '@/core/players'
import { seeded } from '@/core/random'
import type { AnyModule } from '@/games/types'
import { BEAT, MAX_MEMBERS, parseCode, randomCode } from './protocol'
import { Room } from './room'

interface State {
  ids: string[]
  done: Record<string, number>
  scores: Record<string, number>
}

/** Jeu minimal : chacun joue une fois, puis marque un point. */
const module: AnyModule = {
  engine: {
    create: (players: Player[], _config: unknown, _ctx: unknown, carry): State => ({
      ids: players.map((player) => player.id),
      done: {},
      scores: { ...carry.scores },
    }),
    reduce(state: State, action: { type: 'play' } | CommonAction, ctx: ActionCtx): State {
      if (action.type === 'play' && ctx.by) {
        return {
          ...state,
          done: { ...state.done, [ctx.by]: (state.done[ctx.by] ?? 0) + 1 },
          scores: { ...state.scores, [ctx.by]: (state.scores[ctx.by] ?? 0) + 1 },
        }
      }
      if (action.type === 'force' && ctx.host) {
        return { ...state, done: Object.fromEntries(state.ids.map((id) => [id, 1])) }
      }
      return state
    },
    view: (state: State): BaseView => ({
      phase: 'jeu',
      waiting: state.ids.filter((id) => !state.done[id]),
      scores: state.scores,
    }),
  },
  defaults: () => ({}),
  Settings: () => null,
  Screen: () => null,
}

const profile = (name: string, color: string = COLORS[0]): Profile => ({
  name,
  avatar: AVATARS[0],
  color,
})

function setup() {
  let now = 1_000
  const room = Room.open('ABCD', 'session-hote', profile('Hôte'), {
    memory: memoryDeck(),
    rng: seeded(1),
    clock: () => now,
  })
  const join = (name: string, color?: string) => {
    const result = room.join(`session-${name}`, profile(name, color))
    if (!result.ok) throw new Error(result.reason)
    return result.id
  }
  return { room, join, advance: (ms: number) => void (now += ms) }
}

describe('salon', () => {
  it('distribue des noms et des couleurs uniques', () => {
    const { room, join } = setup()
    join('Max', COLORS[0])
    room.join('autre-session', profile('max', COLORS[0]))
    const { members } = room.snapshot(room.hostId)
    expect(members.map((member) => member.name)).toEqual(['Hôte', 'Max', 'max 2'])
    expect(new Set(members.map((member) => member.color)).size).toBe(3)
  })

  it('donne à chacun son avatar, et le garde après une reconnexion', () => {
    const { room, join } = setup()
    const looks = () => room.snapshot(room.hostId).members.map(({ avatar, color }) => [avatar, color])
    for (const name of ['Max', 'Léa', 'Tom']) join(name)
    expect(new Set(looks().map(([avatar]) => avatar)).size).toBe(4)
    const before = looks()
    room.join('session-Léa', profile('Léa'))
    expect(looks()).toEqual(before)
  })

  it('transporte l’empreinte des selfies, jamais une valeur farfelue', () => {
    const { room, join } = setup()
    const lea = join('Léa')
    const photos = () => room.snapshot(room.hostId).members.map(({ photo }) => photo)
    expect(photos()).toEqual([undefined, undefined])
    room.setProfile(lea, { ...profile('Léa'), photo: '1y5f89iwlew' })
    expect(photos()[1]).toBe('1y5f89iwlew')
    expect(room.photoOf(lea)).toBe('1y5f89iwlew')
    const sneaky = { ...profile('Léa'), photo: 'https://exemple.fr/pixel.gif' }
    room.setProfile(lea, sneaky)
    expect(photos()[1]).toBeUndefined()
    room.setProfile(lea, { ...profile('Léa'), photo: { toString: () => 'x' } as never })
    expect(photos()[1]).toBeUndefined()
  })

  it('reconnaît une session qui revient sans créer de doublon', () => {
    const { room, join } = setup()
    const max = join('Max')
    room.setOnline(max, false)
    expect(room.present()).toHaveLength(1)
    const back = room.join('session-Max', profile('Max'))
    expect(back).toEqual({ ok: true, id: max })
    expect(room.present()).toHaveLength(2)
    expect(room.snapshot(max).members).toHaveLength(2)
  })

  it('ne laisse pas l’hôte entrer une seconde fois dans son salon', () => {
    const { room } = setup()
    const session = room.toJSON().members[0]!.session
    expect(room.join(session, profile('Hôte'))).toEqual({ ok: false, reason: 'hote' })
    expect(room.present()).toHaveLength(1)
  })

  it('refuse les exclus et les salons pleins', () => {
    const { room, join } = setup()
    const max = join('Max')
    room.kick(max)
    expect(room.join('session-Max', profile('Max'))).toEqual({ ok: false, reason: 'exclu' })
    for (let i = 1; i < MAX_MEMBERS; i++) join(`J${i}`)
    expect(room.join('session-trop', profile('Trop'))).toEqual({ ok: false, reason: 'complet' })
  })

  it('ne traite jamais deux fois une action renvoyée après une coupure', () => {
    const { room, join } = setup()
    const max = join('Max')
    room.start('bombe', module, {})
    const n = room.snapshot(max).match!.n
    room.dispatchOnce(max, 1, { type: 'play' }, n)
    room.dispatchOnce(max, 1, { type: 'play' }, n)
    expect(room.snapshot(max).match!.view.scores[max]).toBe(1)
    room.dispatchOnce(max, 2, { type: 'play' }, n)
    expect(room.snapshot(max).match!.view.scores[max]).toBe(2)
    expect(room.ackOf(max)).toBe(2)
  })

  it('ignore les actions d’une manche précédente et des spectateurs', () => {
    const { room, join } = setup()
    const max = join('Max')
    room.start('bombe', module, {})
    const n = room.snapshot(max).match!.n
    const late = join('Tard')
    room.dispatchOnce(late, 1, { type: 'play' }, n)
    expect(room.snapshot(max).match!.view.scores[late]).toBeUndefined()
    room.again()
    room.dispatchOnce(max, 1, { type: 'play' }, n)
    expect(room.snapshot(max).match!.view.scores[max]).toBeUndefined()
    // Le retardataire entre dans la manche suivante.
    expect(room.snapshot(late).match!.players.map((player) => player.id)).toContain(late)
  })

  it('n’attend plus un joueur parti depuis trop longtemps', () => {
    const { room, join, advance } = setup()
    const max = join('Max')
    room.start('bombe', module, {})
    room.dispatch(room.hostId, { type: 'play' })
    room.setOnline(max, false)
    advance(BEAT.skipAbsent - 1_000)
    room.tick()
    expect(room.snapshot(max).match!.view.waiting).toEqual([max])
    advance(2_000)
    room.tick()
    expect(room.snapshot(max).match!.view.waiting).toEqual([])
  })

  it('laisse sa chance à un joueur qui revient à temps', () => {
    const { room, join, advance } = setup()
    const max = join('Max')
    room.start('bombe', module, {})
    room.dispatch(room.hostId, { type: 'play' })
    room.setOnline(max, false)
    advance(5_000)
    room.join('session-Max', profile('Max'))
    advance(60_000)
    room.tick()
    expect(room.snapshot(max).match!.view.waiting).toEqual([max])
  })

  it('conserve les scores d’une manche à l’autre et après un retour au salon', () => {
    const { room, join } = setup()
    const max = join('Max')
    room.start('bombe', module, {})
    room.dispatch(max, { type: 'play' })
    room.again()
    room.dispatch(max, { type: 'play' })
    room.stop()
    expect(room.scoresOf('bombe')[max]).toBe(2)
    room.start('bombe', module, {})
    expect(room.snapshot(max).match!.view.scores[max]).toBe(2)
    room.stop()
    room.resetScores('bombe')
    expect(room.scoresOf('bombe')).toEqual({})
  })

  it('se sauvegarde et reprend après un rechargement de l’hôte', () => {
    const { room, join } = setup()
    const max = join('Max')
    room.start('bombe', module, {})
    room.dispatch(max, { type: 'play' })
    const saved = JSON.parse(JSON.stringify(room))
    const back = Room.resume(saved, module, { memory: memoryDeck(), clock: () => 1_000 })
    expect(back.snapshot(back.hostId).match!.view.scores[max]).toBe(1)
    expect(back.snapshot(back.hostId).members.map((member) => member.online)).toEqual([true, false])
    expect(back.join('session-Max', profile('Max'))).toEqual({ ok: true, id: max })
  })

  it('prévient à chaque changement', () => {
    const { room, join } = setup()
    room.onChange = vi.fn()
    join('Max')
    expect(room.onChange).toHaveBeenCalledTimes(1)
  })

  it('assainit les profils reçus du réseau', () => {
    const { room } = setup()
    const result = room.join('session-x', { name: '  ', avatar: '<b>', color: 'red' })
    expect(result.ok).toBe(true)
    const member = room.snapshot(room.hostId).members[1]!
    expect(member.name).toBe('Anonyme')
    expect(AVATARS).toContain(member.avatar)
    expect(COLORS).toContain(member.color)
  })
})

describe('codes', () => {
  it('génère quatre lettres sans ambiguïté', () => {
    for (let i = 0; i < 200; i++) expect(randomCode()).toMatch(/^[A-HJKMNP-VXYZ]{4}$/)
  })

  it('accepte un code ou un lien d’invitation', () => {
    expect(parseCode(' ab-cd ')).toBe('ABCD')
    expect(parseCode('https://x.github.io/Partygames/#/rejoindre/kmqz')).toBe('KMQZ')
    expect(parseCode('abc')).toBeNull()
  })
})
