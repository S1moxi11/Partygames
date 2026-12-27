import { create } from 'zustand'
import type { PlayerId, Scores } from '@/core/engine'
import type { Profile } from '@/core/players'
import { randomId } from '@/core/random'
import { loadGame } from '@/games/registry'
import type { GameId, LiveChannel } from '@/games/types'
import { load, remove, save } from '@/lib/storage'
import { GuestLink, type GuestStatus } from '@/net/guest'
import { HostLink, type HostStatus } from '@/net/host'
import { applyOps, diff, toJson, type Json } from '@/net/patch'
import { randomCode, type Album, type Snapshot } from '@/net/protocol'
import { Room, type RoomData } from '@/net/room'
import { photoOf, showPhoto } from './photos'
import { sessionId, useProfile } from './players'
import { deckMemory } from './settings'

interface RoomStore {
  role: 'hote' | 'invite' | null
  code: string | null
  status: HostStatus | GuestStatus | null
  snapshot: Snapshot | null
}

interface SavedHost {
  token: string
  room: RoomData
  savedAt: number
}

interface SavedGuest {
  code: string
  savedAt: number
}

const EMPTY: RoomStore = { role: null, code: null, status: null, snapshot: null }
const services = { memory: deckMemory }
const album: Album = {
  has: (mark) => photoOf(mark) !== undefined,
  get: photoOf,
  add: showPhoto,
}
/** Durée pendant laquelle un salon quitté sans prévenir peut être repris. */
const RESUME = 6 * 3_600_000

export const useRoom = create<RoomStore>(() => EMPTY)

// Objets vivants, hors de React : ils survivent aux changements d'écran.
let room: Room | null = null
let hostLink: HostLink | null = null
let guestLink: GuestLink | null = null
let ticker: ReturnType<typeof setInterval> | undefined
let saver: ReturnType<typeof setTimeout> | undefined
let token = ''
const listeners = new Set<(data: unknown, from: PlayerId) => void>()
/** Un salon n'a qu'un hôte : les onglets d'un même téléphone se passent la main. */
const tabs = typeof BroadcastChannel === 'function' ? new BroadcastChannel('partygames:hote') : null

interface TabMessage {
  t: 'prendre' | 'lache'
  code: string
}

function emit(data: unknown, from: PlayerId): void {
  for (const listener of listeners) listener(data, from)
}

// ─── Hôte ────────────────────────────────────────────────────────────────

function persistHost(): void {
  clearTimeout(saver)
  saver = undefined
  if (room) save('hote', { token, room: room.toJSON(), savedAt: Date.now() } satisfies SavedHost)
}

function refreshHost(): void {
  if (!room) return
  const next = toJson(room.snapshot(room.hostId))
  const previous = useRoom.getState().snapshot as unknown as Json
  // Mêmes références pour ce qui n'a pas bougé, comme chez les invités.
  const shared = previous === null ? next : applyOps(previous, diff(previous, next))
  useRoom.setState({ snapshot: shared as unknown as Snapshot })
  hostLink?.broadcast()
  saver ??= setTimeout(persistHost, 800)
}

function attachHost(opened: Room, secret: string, resumed: boolean): void {
  room = opened
  token = secret
  useRoom.setState({ role: 'hote', code: opened.code, status: 'ouverture', snapshot: null })
  hostLink = new HostLink(
    opened,
    secret,
    album,
    {
      onStatus: (status) => useRoom.setState({ status }),
      onLive: emit,
      onCodeTaken: retryCode,
    },
    resumed,
  )
  opened.onChange = refreshHost
  clearInterval(ticker)
  ticker = setInterval(() => opened.tick(), 200)
  hostLink.open()
  refreshHost()
}

/** Code déjà pris : personne n'a encore pu entrer, on en tire simplement un autre. */
function retryCode(): void {
  const selected = useRoom.getState().snapshot?.selected ?? null
  detach()
  openRoom(useProfile.getState().profile, selected)
}

export function openRoom(profile: Profile, game: GameId | null): void {
  leaveRoom()
  const opened = Room.open(randomCode(), sessionId(), profile, services)
  if (game) opened.select(game)
  attachHost(opened, randomId(24), false)
}

function asHost(run: (room: Room) => void): void {
  if (room) run(room)
}

export const selectGame = (game: GameId | null) => asHost((host) => host.select(game))
export const playAgain = () => asHost((host) => host.again())
export const stopGame = () => asHost((host) => host.stop())
export const resetRoomScores = (game: GameId) => asHost((host) => host.resetScores(game))
export const roomScores = (game: GameId): Scores => room?.scoresOf(game) ?? {}

export async function startGame(game: GameId, config: unknown): Promise<void> {
  const module = await loadGame(game)
  room?.start(game, module, config)
}

export function kick(id: PlayerId): void {
  hostLink?.kick(id)
  room?.kick(id)
}

// ─── Invité ──────────────────────────────────────────────────────────────

/** Fins de connexion définitives : inutile de proposer de revenir. */
const OVER: ReadonlySet<GuestStatus> = new Set([
  'introuvable',
  'ferme',
  'exclu',
  'complet',
  'hote',
  'version',
  'incompatible',
])

export function joinRoom(code: string, profile: Profile, returning = false): void {
  leaveRoom()
  useRoom.setState({ role: 'invite', code, status: 'connexion', snapshot: null })
  guestLink = new GuestLink(
    code,
    sessionId(),
    profile,
    album,
    {
      onStatus(status) {
        useRoom.setState({ status })
        if (status === 'ouvert') save('invite', { code, savedAt: Date.now() } satisfies SavedGuest)
        if (OVER.has(status)) remove('invite')
      },
      onSnapshot: (snapshot) => useRoom.setState({ snapshot }),
      onLive: emit,
    },
    returning,
  )
  guestLink.start()
}

// ─── Commun ──────────────────────────────────────────────────────────────

function detach(handover = false): void {
  clearInterval(ticker)
  clearTimeout(saver)
  saver = undefined
  hostLink?.close(handover)
  hostLink = null
  room = null
}

/** Quitte pour de bon : l'hôte ferme le salon, un invité libère sa place. */
export function leaveRoom(): void {
  if (room) {
    detach()
    remove('hote')
  }
  if (guestLink) {
    guestLink.stop(true)
    guestLink = null
    remove('invite')
  }
  useRoom.setState(EMPTY)
}

/** Relance la connexion après un échec ou une ouverture dans un autre onglet. */
export function retryJoin(): void {
  const { role, code } = useRoom.getState()
  // Sans rôle, la page du salon reprend d'elle-même celui qui est enregistré.
  if (role === 'hote') useRoom.setState(EMPTY)
  else if (code) joinRoom(code, useProfile.getState().profile)
}

export interface Resumable {
  role: 'hote' | 'invite'
  code: string
  savedAt: number
}

export function resumableRoom(): Resumable | null {
  const recent = (savedAt: number) => Date.now() - savedAt < RESUME
  const hosted = load<SavedHost>('hote')
  if (hosted && recent(hosted.savedAt)) {
    return { role: 'hote', code: hosted.room.code, savedAt: hosted.savedAt }
  }
  const joined = load<SavedGuest>('invite')
  if (joined && recent(joined.savedAt)) return { role: 'invite', ...joined }
  return null
}

/** Laisse à un éventuel autre onglet le temps d'enregistrer le salon et de le lâcher. */
function takeOver(code: string): Promise<void> {
  if (!tabs) return Promise.resolve()
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer)
      tabs.removeEventListener('message', hear)
      resolve()
    }
    const hear = ({ data }: MessageEvent<TabMessage>) => {
      if (data.t === 'lache' && data.code === code) done()
    }
    const timer = setTimeout(done, 150)
    tabs.addEventListener('message', hear)
    tabs.postMessage({ t: 'prendre', code } satisfies TabMessage)
  })
}

/** Reprend le salon après un rechargement de page. */
export async function resumeRoom(): Promise<boolean> {
  if (useRoom.getState().role) return true
  const target = resumableRoom()
  if (!target) return false
  if (target.role === 'invite') {
    joinRoom(target.code, useProfile.getState().profile, true)
    return true
  }
  await takeOver(target.code)
  const saved = load<SavedHost>('hote')
  if (!saved) return false
  const module = saved.room.match ? await loadGame(saved.room.match.game) : null
  if (useRoom.getState().role) return true
  attachHost(Room.resume(saved.room, module, services), saved.token, true)
  return true
}

export function forgetRoom(): void {
  remove('hote')
  remove('invite')
}

export function sendAction(action: unknown): void {
  const match = useRoom.getState().snapshot?.match
  if (!match) return
  if (room) room.dispatch(room.hostId, action, match.n)
  else guestLink?.send(action, match.n)
}

export function changeProfile(profile: Profile): void {
  useProfile.getState().setProfile(profile)
  if (room) room.setProfile(room.hostId, profile)
  else guestLink?.setProfile(profile)
}

export function roomNow(): number {
  return guestLink?.now() ?? Date.now()
}

export const roomLive: LiveChannel = {
  send(data) {
    if (room) hostLink?.live(data, room.hostId)
    else guestLink?.sendLive(data)
  },
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}

tabs?.addEventListener('message', ({ data }: MessageEvent<TabMessage>) => {
  if (data.t !== 'prendre' || room?.code !== data.code) return
  persistHost()
  detach(true)
  useRoom.setState({ status: 'remplace', snapshot: null })
  tabs.postMessage({ t: 'lache', code: data.code } satisfies TabMessage)
})

if (typeof window !== 'undefined') {
  // iOS peut fermer la page sans autre avertissement.
  window.addEventListener('pagehide', persistHost)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') persistHost()
  })
}
