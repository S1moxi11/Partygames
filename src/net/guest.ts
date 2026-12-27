import type { DataConnection, Peer } from 'peerjs'
import type { PlayerId } from '@/core/engine'
import { isPhoto, photoMark } from '@/core/photo'
import type { Profile } from '@/core/players'
import { applyOps, diff, type Json } from './patch'
import { createPeer, roomPeerId } from './peer'
import {
  BEAT,
  decode,
  encode,
  PROTOCOL,
  type Album,
  type GuestMessage,
  type HostMessage,
  type RejectReason,
  type Snapshot,
} from './protocol'

export type GuestStatus =
  | 'connexion'
  | 'ouvert'
  | 'reconnexion'
  /** Aucun hôte ne répond à ce code. */
  | 'introuvable'
  | 'incompatible'
  | 'ferme'
  /** Le même joueur vient de s'ouvrir ailleurs. */
  | 'remplace'
  | RejectReason

export interface GuestEvents {
  onStatus(status: GuestStatus): void
  onSnapshot(snapshot: Snapshot): void
  onLive(data: unknown, from: PlayerId): void
}

const RETRY = [250, 800, 1_500, 2_500, 4_000]
const DIAL_TIMEOUT = 12_000

/**
 * Extrémité « invité ». Chaque tentative utilise un Peer neuf : après une mise
 * en veille, on ne dépend ainsi d'aucun socket à moitié mort. La session,
 * rangée dans localStorage, fait reconnaître le joueur par l'hôte.
 */
export class GuestLink {
  private code: string
  private session: string
  private profile: Profile
  private album: Album
  private events: GuestEvents
  private peer: Peer | null = null
  private conn: DataConnection | null = null
  private state: Json = null
  private stopped = false
  private everJoined: boolean
  private attempts = 0
  private lastHeard = 0
  private lastBeat = 0
  private nextActionId = 1
  /** Actions pas encore confirmées, renvoyées après une coupure. */
  private outbox: Extract<GuestMessage, { t: 'action' }>[] = []
  /** Selfies déjà réclamés sur la connexion en cours. */
  private wanted = new Set<string>()
  private offset = 0
  private bestRtt = Infinity
  private dialTimer: ReturnType<typeof setTimeout> | undefined
  private retryTimer: ReturnType<typeof setTimeout> | undefined
  private probeTimer: ReturnType<typeof setTimeout> | undefined
  private beatTimer: ReturnType<typeof setInterval> | undefined

  /** `returning` : on revient dans un salon déjà rejoint, donc on insiste. */
  constructor(
    code: string,
    session: string,
    profile: Profile,
    album: Album,
    events: GuestEvents,
    returning: boolean,
  ) {
    this.code = code
    this.session = session
    this.profile = profile
    this.album = album
    this.events = events
    this.everJoined = returning
  }

  start(): void {
    this.stopped = false
    this.beatTimer = setInterval(() => this.beat(), BEAT.ping)
    document.addEventListener('visibilitychange', this.onVisibility)
    window.addEventListener('online', this.onWake)
    window.addEventListener('pageshow', this.onWake)
    this.lastBeat = Date.now()
    this.events.onStatus(this.everJoined ? 'reconnexion' : 'connexion')
    void this.dial()
  }

  /** `bye` : quitte le salon pour de bon, au lieu d'une simple coupure. */
  stop(bye = false): void {
    if (bye) this.transmit({ t: 'bye' })
    this.stopped = true
    clearInterval(this.beatTimer)
    clearTimeout(this.retryTimer)
    clearTimeout(this.probeTimer)
    document.removeEventListener('visibilitychange', this.onVisibility)
    window.removeEventListener('online', this.onWake)
    window.removeEventListener('pageshow', this.onWake)
    this.hangUp(bye ? 400 : 0)
  }

  /** Heure de l'hôte. */
  now(): number {
    return Date.now() + this.offset
  }

  // ─── Connexion ─────────────────────────────────────────────────────────

  private hangUp(delay = 0): void {
    clearTimeout(this.dialTimer)
    const { peer } = this
    this.peer = null
    this.conn = null
    if (peer && delay > 0) setTimeout(() => peer.destroy(), delay)
    else peer?.destroy()
  }

  private async dial(): Promise<void> {
    if (this.stopped) return
    clearTimeout(this.retryTimer)
    this.hangUp()

    let peer: Peer
    try {
      peer = await createPeer()
    } catch {
      this.failed()
      return
    }
    if (this.stopped || this.peer) {
      peer.destroy()
      return
    }
    this.peer = peer
    const current = () => this.peer === peer && !this.stopped

    this.dialTimer = setTimeout(() => {
      if (current()) this.failed()
    }, DIAL_TIMEOUT)

    peer.on('open', () => {
      if (!current() || this.conn) return
      const conn = peer.connect(roomPeerId(this.code), { reliable: true, serialization: 'binary' })
      if (!conn) {
        this.failed()
        return
      }
      this.conn = conn
      conn.on('open', () => {
        if (!current()) return
        this.lastHeard = Date.now()
        this.transmit({
          t: 'hello',
          v: PROTOCOL,
          session: this.session,
          profile: this.profile,
        })
      })
      conn.on('data', (data) => {
        if (current()) this.receive(data)
      })
      conn.on('close', () => {
        if (current()) this.failed()
      })
      conn.on('error', () => {
        if (current()) this.failed()
      })
    })

    peer.on('error', (error) => {
      if (!current()) return
      if (error.type === 'browser-incompatible') this.finish('incompatible')
      else if (error.type === 'peer-unavailable') this.failed(true)
      else if (!this.conn?.open) this.failed()
    })
  }

  private failed(absent = false): void {
    if (this.stopped) return
    this.hangUp()
    if (absent && !this.everJoined) {
      this.finish('introuvable')
      return
    }
    this.events.onStatus(this.everJoined ? 'reconnexion' : 'connexion')
    clearTimeout(this.retryTimer)
    const delay = RETRY[Math.min(this.attempts++, RETRY.length - 1)]
    this.retryTimer = setTimeout(() => void this.dial(), delay)
  }

  private finish(status: GuestStatus): void {
    this.stop()
    this.events.onStatus(status)
  }

  // ─── Heartbeat ─────────────────────────────────────────────────────────

  private beat(): void {
    const gap = Date.now() - this.lastBeat
    this.lastBeat = Date.now()
    if (gap > BEAT.ping * 2) {
      // La page sort de veille : on sonde avant de conclure à une coupure.
      this.onWake()
      return
    }
    if (!this.conn?.open) return
    if (Date.now() - this.lastHeard > BEAT.hostSilent) {
      this.failed()
      return
    }
    this.ping()
  }

  private ping(): void {
    this.transmit({ t: 'ping', at: Date.now() })
  }

  private onVisibility = () => {
    if (document.visibilityState === 'visible') this.onWake()
  }

  /** Déverrouillage du téléphone ou retour du réseau : on vérifie tout de suite. */
  private onWake = () => {
    if (this.stopped) return
    this.attempts = Math.min(this.attempts, 1)
    if (!this.conn?.open) {
      // Une tentative déjà en cours a pu geler avec la page : on repart à neuf.
      if (this.everJoined) void this.dial()
      return
    }
    const heard = this.lastHeard
    this.ping()
    clearTimeout(this.probeTimer)
    this.probeTimer = setTimeout(() => {
      if (!this.stopped && this.conn && this.lastHeard === heard) this.failed()
    }, 1_800)
  }

  // ─── Messages ──────────────────────────────────────────────────────────

  private transmit(message: GuestMessage): void {
    if (this.conn?.open) void this.conn.send(encode(message))
  }

  private receive(data: unknown): void {
    const message = decode<HostMessage>(data)
    if (!message) return
    this.lastHeard = Date.now()

    switch (message.t) {
      case 'welcome':
        clearTimeout(this.dialTimer)
        this.attempts = 0
        this.everJoined = true
        this.bestRtt = Infinity
        this.offset = message.now - Date.now()
        this.wanted.clear()
        this.replace(message.state)
        this.nextActionId = Math.max(this.nextActionId, message.ack + 1)
        this.outbox = this.outbox.filter((action) => action.id > message.ack)
        for (const action of this.outbox) this.transmit(action)
        this.events.onStatus('ouvert')
        this.ping()
        break
      case 'sync':
        this.replace(message.state)
        break
      case 'patch':
        try {
          this.state = applyOps(this.state, message.ops)
          this.publish()
        } catch {
          this.transmit({ t: 'resync' })
        }
        break
      case 'pong':
        this.adjustClock(message.at, message.now)
        break
      case 'ack':
        this.outbox = this.outbox.filter((action) => action.id > message.id)
        break
      case 'live':
        this.events.onLive(message.d, message.from)
        break
      case 'want': {
        const mine = this.profile.photo && this.album.get(this.profile.photo)
        if (mine) this.transmit({ t: 'photo', data: mine })
        break
      }
      case 'photo': {
        const mark = isPhoto(message.data) ? photoMark(message.data) : ''
        if (this.wanted.has(mark)) this.album.add(mark, message.data)
        break
      }
      case 'reject':
        this.finish(message.reason)
        break
      case 'replaced':
        this.finish('remplace')
        break
      case 'closed':
        this.finish('ferme')
        break
    }
  }

  /** L'échange le plus rapide donne le décalage d'horloge le plus fiable. */
  private adjustClock(sentAt: number, hostNow: number): void {
    const rtt = Date.now() - sentAt
    if (rtt < 0 || rtt > this.bestRtt) {
      // Laisse vieillir la meilleure mesure pour suivre une horloge qui dérive.
      this.bestRtt *= 1.05
      return
    }
    this.bestRtt = rtt
    this.offset = hostNow + rtt / 2 - Date.now()
  }

  /** Remplace l'état en réutilisant les branches identiques. */
  private replace(state: Json): void {
    this.state = this.state === null ? state : applyOps(this.state, diff(this.state, state))
    this.publish()
  }

  private publish(): void {
    const snapshot = this.state as unknown as Snapshot
    this.askPhotos(snapshot)
    this.events.onSnapshot(snapshot)
  }

  private askPhotos({ members, match }: Snapshot): void {
    const marks = new Set([...members, ...(match?.players ?? [])].flatMap(({ photo }) => photo ?? []))
    const missing = [...marks].filter((mark) => !this.album.has(mark) && !this.wanted.has(mark))
    if (missing.length === 0) return
    for (const mark of missing) this.wanted.add(mark)
    this.transmit({ t: 'want', marks: missing })
  }

  // ─── Envoi ─────────────────────────────────────────────────────────────

  send(action: unknown, n: number): void {
    const message = { t: 'action', id: this.nextActionId++, n, a: action } as const
    this.outbox.push(message)
    this.transmit(message)
  }

  sendLive(data: unknown): void {
    this.transmit({ t: 'live', d: data })
  }

  setProfile(profile: Profile): void {
    this.profile = profile
    this.transmit({ t: 'profile', profile })
  }
}
