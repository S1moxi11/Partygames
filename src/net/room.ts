import type { Player, PlayerId, Scores } from '@/core/engine'
import { Match, type MatchData, type Services } from '@/core/match'
import { isMark } from '@/core/photo'
import {
  asPlayer,
  AVATARS,
  COLORS,
  freeAvatar,
  freeColor,
  NAME_MAX,
  uniqueName,
  type Profile,
} from '@/core/players'
import { randomId } from '@/core/random'
import { clean } from '@/core/text'
import type { AnyModule, GameId } from '@/games/types'
import { BEAT, MAX_MEMBERS, type RejectReason, type Snapshot } from './protocol'

interface Member {
  /** Secret partagé entre l'appareil et l'hôte : c'est lui qui permet de revenir. */
  session: string
  player: Player
  online: boolean
  /** Dernière action traitée, pour ignorer les renvois après une coupure. */
  ack: number
}

export interface RoomData {
  code: string
  hostId: PlayerId
  members: Member[]
  banned: string[]
  selected: GameId | null
  scores: Partial<Record<GameId, Scores>>
  /** Nombre de manches lancées depuis l'ouverture : numérote les parties. */
  launches: number
  /** Manche du jeu en cours. */
  round: number
  match: MatchData | null
}

export type JoinResult = { ok: true; id: PlayerId } | { ok: false; reason: RejectReason }

/**
 * Salon tel que l'hôte le connaît : liste des joueurs et partie en cours.
 * Aucune dépendance à PeerJS, ce qui le rend testable et sérialisable.
 */
export class Room {
  private data: RoomData
  private services: Services
  private match: Match | null = null
  /** Date du passage hors ligne, pour ne pas bloquer la partie. */
  private awaySince = new Map<PlayerId, number>()
  onChange: () => void = () => {}

  private constructor(data: RoomData, services: Services) {
    this.data = data
    this.services = services
  }

  static open(code: string, session: string, profile: Profile, services: Services): Room {
    const id = randomId(8)
    const player = asPlayer({ id, ...sanitizeProfile(profile) })
    return new Room(
      {
        code,
        hostId: id,
        members: [{ session, player, online: true, ack: 0 }],
        banned: [],
        selected: null,
        scores: {},
        launches: 0,
        round: 0,
        match: null,
      },
      services,
    )
  }

  /** Reprend un salon enregistré. `module` est le jeu de la partie en cours. */
  static resume(data: RoomData, module: AnyModule | null, services: Services): Room {
    const members = data.members.map((member) => ({
      ...member,
      online: member.player.id === data.hostId,
    }))
    const room = new Room({ ...data, members, match: null }, services)
    // Partie d'une ancienne version : le salon reprend, sans elle.
    if (data.match && module && !module.outdated?.(data.match.state)) {
      room.match = new Match(module, services, data.match)
    }
    const now = room.now()
    for (const { player, online } of members) if (!online) room.awaySince.set(player.id, now)
    return room
  }

  private now(): number {
    return (this.services.clock ?? Date.now)()
  }

  get code(): string {
    return this.data.code
  }

  get hostId(): PlayerId {
    return this.data.hostId
  }

  get running(): boolean {
    return this.match !== null
  }

  toJSON(): RoomData {
    return { ...this.data, match: this.match?.data ?? null }
  }

  private update(patch: Partial<RoomData>): void {
    this.data = { ...this.data, ...patch }
    this.onChange()
  }

  private member(id: PlayerId): Member | undefined {
    return this.data.members.find((member) => member.player.id === id)
  }

  private patchMember(id: PlayerId, patch: Partial<Member>, silent = false): void {
    const members = this.data.members.map((member) =>
      member.player.id === id ? { ...member, ...patch } : member,
    )
    if (silent) this.data = { ...this.data, members }
    else this.update({ members })
  }

  // ─── Joueurs ───────────────────────────────────────────────────────────

  /** Première arrivée ou retour après une coupure. */
  join(session: string, profile: Profile): JoinResult {
    if (this.data.banned.includes(session)) return { ok: false, reason: 'exclu' }

    const known = this.data.members.find((member) => member.session === session)
    if (known) {
      const { id } = known.player
      // L'hôte ouvre son propre lien dans un autre onglet : il n'a pas à se dédoubler.
      if (id === this.data.hostId) return { ok: false, reason: 'hote' }
      this.awaySince.delete(id)
      const player = this.uniqueProfile(profile, id)
      // En pleine partie, on ne change ni nom ni couleur sous les yeux des autres.
      this.patchMember(id, {
        online: true,
        player: this.match ? known.player : asPlayer({ id, ...player }),
      })
      return { ok: true, id }
    }

    if (this.data.members.length >= MAX_MEMBERS) return { ok: false, reason: 'complet' }

    const id = randomId(8)
    const player = asPlayer({ id, ...this.uniqueProfile(profile, id) })
    this.update({ members: [...this.data.members, { session, player, online: true, ack: 0 }] })
    return { ok: true, id }
  }

  /** Un nom, un avatar et une couleur que personne d'autre n'a dans le salon. */
  private uniqueProfile(profile: Profile, self: PlayerId): Profile {
    const players = this.data.members.map((member) => member.player)
    const others = players.filter((player) => player.id !== self)
    const mine = players.find((player) => player.id === self)
    const names = others.map((player) => player.name)
    const avatars = others.map((player) => player.avatar)
    const colors = others.map((player) => player.color)
    const safe = sanitizeProfile(profile)
    // Le choix demandé, sinon celui déjà porté : se reconnecter ne change pas de tête.
    const keep = (wanted: string, current: string | undefined, taken: readonly string[]) =>
      [wanted, current].find((item) => item !== undefined && !taken.includes(item))
    return {
      name: uniqueName(safe.name, names),
      avatar: keep(safe.avatar, mine?.avatar, avatars) ?? freeAvatar(avatars, Math.random()),
      color: keep(safe.color, mine?.color, colors) ?? freeColor(colors),
      photo: safe.photo,
    }
  }

  setProfile(id: PlayerId, profile: Profile): void {
    if (this.match || !this.member(id)) return
    this.patchMember(id, { player: asPlayer({ id, ...this.uniqueProfile(profile, id) }) })
  }

  setOnline(id: PlayerId, online: boolean): void {
    const member = this.member(id)
    if (!member || member.online === online) return
    if (online) this.awaySince.delete(id)
    else this.awaySince.set(id, this.now())
    this.patchMember(id, { online })
  }

  leave(id: PlayerId): void {
    if (id === this.data.hostId) return
    // Zéro : la partie n'attend plus du tout ce joueur.
    this.awaySince.set(id, 0)
    this.update({ members: this.data.members.filter((member) => member.player.id !== id) })
  }

  kick(id: PlayerId): void {
    const member = this.member(id)
    if (!member || id === this.data.hostId) return
    this.data = { ...this.data, banned: [...this.data.banned, member.session] }
    this.leave(id)
  }

  /** Empreinte du selfie d'un membre. */
  photoOf(id: PlayerId): string | undefined {
    return this.member(id)?.player.photo
  }

  /** Joueurs présents : ce sont eux qui jouent la prochaine manche. */
  present(): Player[] {
    return this.data.members.filter((member) => member.online).map((member) => member.player)
  }

  // ─── Partie ────────────────────────────────────────────────────────────

  select(game: GameId | null): void {
    if (this.data.selected !== game) this.update({ selected: game })
  }

  start(game: GameId, module: AnyModule, config: unknown): void {
    this.launch(game, module, config, 1)
  }

  /** Manche suivante, avec les joueurs présents à cet instant. */
  again(): void {
    if (!this.match) return
    const { game, config } = this.match.data
    this.keepScores()
    this.launch(game, this.match.module, config, this.data.round + 1)
  }

  private launch(game: GameId, module: AnyModule, config: unknown, round: number): void {
    const players = this.present()
    const adapted = module.adapt?.(config, players, 'online') ?? config
    if (module.problem?.(adapted, players, 'online')) return
    const n = this.data.launches + 1
    this.match = Match.start(
      module,
      this.services,
      { game, n, mode: 'online', players, config: adapted },
      { scores: this.data.scores[game] ?? {}, round },
    )
    this.update({ selected: game, launches: n, round })
  }

  private keepScores(): void {
    if (!this.match) return
    const { game } = this.match.data
    this.data = { ...this.data, scores: { ...this.data.scores, [game]: this.match.scores } }
  }

  stop(): void {
    if (!this.match) return
    this.keepScores()
    this.match = null
    this.update({ round: 0 })
  }

  scoresOf(game: GameId): Scores {
    return this.data.scores[game] ?? {}
  }

  resetScores(game: GameId): void {
    this.update({ scores: { ...this.data.scores, [game]: {} } })
  }

  dispatch(id: PlayerId, action: unknown, n = this.match?.data.n): void {
    if (!this.match || n !== this.match.data.n) return
    if (!this.match.data.players.some((player) => player.id === id)) return
    if (this.match.dispatch(action, id, id === this.data.hostId)) this.onChange()
  }

  /** Action numérotée venue d'un invité. Un renvoi après coupure est sans effet. */
  dispatchOnce(id: PlayerId, actionId: number, action: unknown, n: number): void {
    const member = this.member(id)
    if (!member || actionId <= member.ack) return
    this.patchMember(id, { ack: actionId }, true)
    this.dispatch(id, action, n)
  }

  ackOf(id: PlayerId): number {
    return this.member(id)?.ack ?? 0
  }

  tick(): void {
    if (!this.match) return
    let changed = this.match.tick()
    if (this.onlyAbsentRemain() && this.match.dispatch({ type: 'force' }, this.data.hostId, true)) {
      changed = true
    }
    if (changed) this.onChange()
  }

  /** Vrai quand la partie n'attend plus que des joueurs partis depuis un moment. */
  private onlyAbsentRemain(): boolean {
    if (!this.match || this.awaySince.size === 0) return false
    const { waiting } = this.match.view(null)
    const now = this.now()
    return (
      waiting.length > 0 &&
      waiting.every((id) => {
        const since = this.awaySince.get(id)
        return since !== undefined && now - since > BEAT.skipAbsent
      })
    )
  }

  snapshot(viewer: PlayerId): Snapshot {
    const { code, hostId, members, selected } = this.data
    return {
      code,
      you: viewer,
      hostId,
      members: members.map(({ player, online }) => ({ ...player, online })),
      selected,
      match: this.match && {
        game: this.match.data.game,
        n: this.match.data.n,
        players: this.match.data.players,
        view: this.match.view(viewer),
      },
    }
  }
}

function sanitizeProfile(profile: Profile): Profile {
  const raw: Partial<Profile> = typeof profile === 'object' && profile !== null ? profile : {}
  return {
    name: clean(raw.name, NAME_MAX) || 'Anonyme',
    avatar: AVATARS.find((avatar) => avatar === raw.avatar) ?? AVATARS[0],
    color: COLORS.find((color) => color === raw.color) ?? COLORS[0],
    photo: isMark(raw.photo) ? raw.photo : null,
  }
}
