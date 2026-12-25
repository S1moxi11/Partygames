import { create } from 'zustand'
import type { Player, PlayerId } from '@/core/engine'
import { freeAvatar, freeColor, NAME_MAX, uniqueName, type Profile } from '@/core/players'
import { randomId } from '@/core/random'
import { clean } from '@/core/text'
import { load, save } from '@/lib/storage'

export interface RosterPlayer extends Player {
  /** Joue ce soir. Les absents restent dans la liste pour la prochaine fois. */
  active: boolean
}

interface Roster {
  players: RosterPlayer[]
  add(name: string): void
  remove(id: PlayerId): void
  toggle(id: PlayerId): void
  update(id: PlayerId, patch: Partial<Profile>): void
  move(id: PlayerId, delta: 1 | -1): void
}

export const ROSTER_MAX = 24

export const useRoster = create<Roster>((set, get) => ({
  players: load<RosterPlayer[]>('joueurs') ?? [],
  add(input) {
    const { players } = get()
    const name = clean(input, NAME_MAX)
    if (!name || players.length >= ROSTER_MAX) return
    const player: RosterPlayer = {
      id: randomId(8),
      name: uniqueName(
        name,
        players.map((item) => item.name),
      ),
      avatar: freeAvatar(
        players.map((item) => item.avatar),
        Math.random(),
      ),
      color: freeColor(players.map((item) => item.color)),
      active: true,
    }
    set({ players: [...players, player] })
  },
  remove: (id) => set({ players: get().players.filter((player) => player.id !== id) }),
  toggle: (id) =>
    set({
      players: get().players.map((player) =>
        player.id === id ? { ...player, active: !player.active } : player,
      ),
    }),
  update(id, patch) {
    const others = get().players.filter((player) => player.id !== id)
    const name = patch.name === undefined ? undefined : clean(patch.name, NAME_MAX)
    set({
      players: get().players.map((player) =>
        player.id === id
          ? {
              ...player,
              ...patch,
              name: name
                ? uniqueName(
                    name,
                    others.map((item) => item.name),
                  )
                : player.name,
            }
          : player,
      ),
    })
  },
  move(id, delta) {
    const players = get().players.slice()
    const from = players.findIndex((player) => player.id === id)
    const to = from + delta
    if (from < 0 || to < 0 || to >= players.length) return
    const [player] = players.splice(from, 1)
    players.splice(to, 0, player!)
    set({ players })
  },
}))

useRoster.subscribe(({ players }) => save('joueurs', players))

export function activePlayers(players: readonly RosterPlayer[]): Player[] {
  return players
    .filter((player) => player.active)
    .map(({ id, name, avatar, color }) => ({ id, name, avatar, color }))
}

interface ProfileStore {
  profile: Profile
  setProfile(patch: Partial<Profile>): void
}

/** Identité utilisée dans les salons. */
export const useProfile = create<ProfileStore>((set, get) => ({
  profile: load<Profile>('profil') ?? {
    name: '',
    avatar: freeAvatar([], Math.random()),
    color: freeColor([]),
  },
  setProfile: (patch) => set({ profile: { ...get().profile, ...patch } }),
}))

useProfile.subscribe(({ profile }) => save('profil', profile))

/** Clé de reconnexion : prouve à l'hôte que c'est bien le même téléphone. */
export function sessionId(): string {
  const known = load<string>('session')
  if (known) return known
  const fresh = randomId(24)
  save('session', fresh)
  return fresh
}
