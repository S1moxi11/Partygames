import type { DataConnection, Peer } from 'peerjs'
import type { PlayerId } from '@/core/engine'
import { isMark, isPhoto, photoMark } from '@/core/photo'
import { diff, toJson, type Json } from './patch'
import { createPeer, roomPeerId } from './peer'
import {
  BEAT,
  decode,
  encode,
  MAX_MEMBERS,
  PROTOCOL,
  type Album,
  type GuestMessage,
  type HostMessage,
} from './protocol'
import type { Room } from './room'

export type HostStatus =
  /** Demande du code au serveur de mise en relation. */
  | 'ouverture'
  | 'ouvert'
  /** Les joueurs connectés continuent, mais personne ne peut entrer. */
  | 'coupure'
  | 'incompatible'

interface Guest {
  conn: DataConnection
  id: PlayerId | null
  /** Dernier état envoyé : base du prochain patch. */
  sent: Json
  lastSeen: number
  /** Silencieux : on cesse d'émettre, il recevra un état complet à son retour. */
  silent: boolean
  /** Selfies qu'il a réclamés et qui ne sont pas encore arrivés jusqu'ici. */
  owed: Set<string>
}

export interface HostEvents {
  onStatus(status: HostStatus): void
  onLive(data: unknown, from: PlayerId): void
  /** Le code est déjà utilisé par quelqu'un d'autre. */
  onCodeTaken(): void
}

const RETRY = [400, 1_000, 2_000, 4_000, 8_000]

/**
 * Extrémité « hôte » : accepte les connexions, distribue à chacun sa vue du
 * salon et surveille les absences. Le jeton stable permet de récupérer le même
 * code après un rechargement de page ou un téléphone resté verrouillé.
 */
export class HostLink {
  private room: Room
  private token: string
  private album: Album
  private events: HostEvents
  private peer: Peer | null = null
  private guests = new Set<Guest>()
  private closed = false
  private everOpened: boolean
  private attempts = 0
  private retryTimer: ReturnType<typeof setTimeout> | undefined
  private openTimer: ReturnType<typeof setTimeout> | undefined
  private beatTimer: ReturnType<typeof setInterval> | undefined
  private flushQueued = false
  private hiddenAt = 0
  private lastCheck = 0

  constructor(room: Room, token: string, album: Album, events: HostEvents, resumed: boolean) {
    this.room = room
    this.token = token
    this.album = album
    this.events = events
    this.everOpened = resumed
  }

  open(): void {
    this.lastCheck = Date.now()
    this.beatTimer = setInterval(() => this.checkSilence(), 1_500)
    document.addEventListener('visibilitychange', this.onVisibility)
    window.addEventListener('online', this.onWake)
    window.addEventListener('pageshow', this.onWake)
    void this.connect()
  }

  /** `handover` : le salon continue dans un autre onglet, les invités doivent y aller. */
  close(handover = false): void {
    this.closed = true
    clearInterval(this.beatTimer)
    clearTimeout(this.retryTimer)
    clearTimeout(this.openTimer)
    document.removeEventListener('visibilitychange', this.onVisibility)
    window.removeEventListener('online', this.onWake)
    window.removeEventListener('pageshow', this.onWake)
    const { peer } = this
    this.peer = null
    if (handover) {
      peer?.destroy()
      return
    }
    for (const guest of this.guests) this.send(guest, { t: 'closed' })
    // Laisse le temps au dernier message de partir.
    setTimeout(() => peer?.destroy(), 400)
  }

  // ─── Serveur de mise en relation ───────────────────────────────────────

  private async connect(): Promise<void> {
    if (this.closed) return
    this.events.onStatus(this.everOpened ? 'coupure' : 'ouverture')
    let peer: Peer
    try {
      peer = await createPeer(roomPeerId(this.room.code), this.token)
    } catch {
      this.scheduleRetry()
      return
    }
    if (this.closed) {
      peer.destroy()
      return
    }
    this.peer = peer

    peer.on('open', () => this.opened())
    peer.on('connection', (conn) => this.accept(conn))
    peer.on('disconnected', () => {
      if (this.peer === peer) this.scheduleRetry()
    })
    peer.on('close', () => {
      if (this.peer !== peer) return
      this.peer = null
      this.scheduleRetry()
    })
    peer.on('error', (error) => {
      if (error.type === 'browser-incompatible') {
        this.closed = true
        this.events.onStatus('incompatible')
      } else if (error.type === 'unavailable-id' && !this.everOpened) {
        this.peer = null
        peer.destroy()
        this.events.onCodeTaken()
      }
      // Les autres erreurs sont suivies de « disconnected » ou concernent un
      // invité qui s'est évaporé pendant la poignée de main.
    })
    this.assumeOpen(peer)
  }

  /**
   * Quand l'ancien socket n'est pas encore oublié, PeerServer nous rebranche
   * dessus sans envoyer « open ». Un silence sans erreur vaut donc accord.
   */
  private assumeOpen(peer: Peer): void {
    clearTimeout(this.openTimer)
    this.openTimer = setTimeout(() => {
      if (this.peer === peer && !peer.disconnected && !peer.destroyed && this.everOpened) {
        this.opened()
      }
    }, 3_500)
  }

  private opened(): void {
    clearTimeout(this.openTimer)
    this.everOpened = true
    this.attempts = 0
    this.events.onStatus('ouvert')
  }

  private scheduleRetry(): void {
    if (this.closed) return
    this.events.onStatus(this.everOpened ? 'coupure' : 'ouverture')
    clearTimeout(this.retryTimer)
    const delay = RETRY[Math.min(this.attempts++, RETRY.length - 1)]
    this.retryTimer = setTimeout(() => this.restore(), delay)
  }

  private restore(): void {
    clearTimeout(this.retryTimer)
    const { peer } = this
    if (this.closed) return
    if (!peer || peer.destroyed) {
      void this.connect()
    } else if (peer.disconnected) {
      peer.reconnect()
      this.assumeOpen(peer)
    }
  }

  private onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      this.hiddenAt = Date.now()
      return
    }
    // Après une longue mise en veille, iOS laisse parfois un socket zombie qui
    // paraît ouvert : on renoue volontairement avec le serveur.
    const away = this.hiddenAt ? Date.now() - this.hiddenAt : 0
    if (away > 15_000 && this.peer && !this.peer.disconnected) this.peer.disconnect()
    this.onWake()
  }

  private onWake = () => {
    this.attempts = 0
    // Au réveil, on repart de zéro : les invités n'ont pas eu l'occasion de parler.
    const now = Date.now()
    for (const guest of this.guests) guest.lastSeen = Math.max(guest.lastSeen, now - 2_000)
    this.restore()
  }

  // ─── Invités ───────────────────────────────────────────────────────────

  private accept(conn: DataConnection): void {
    const guest: Guest = {
      conn,
      id: null,
      sent: null,
      lastSeen: Date.now(),
      silent: false,
      owed: new Set(),
    }
    this.guests.add(guest)
    conn.on('data', (data) => this.receive(guest, data))
    conn.on('close', () => this.drop(guest))
    conn.on('error', () => this.drop(guest))
  }

  private drop(guest: Guest): void {
    if (!this.guests.delete(guest)) return
    if (guest.id && !this.guestOf(guest.id)) this.room.setOnline(guest.id, false)
    guest.conn.close()
  }

  private guestOf(id: PlayerId): Guest | undefined {
    return [...this.guests].find((guest) => guest.id === id && !guest.silent)
  }

  private send(guest: Guest, message: HostMessage): void {
    if (guest.conn.open) void guest.conn.send(encode(message))
  }

  private receive(guest: Guest, data: unknown): void {
    const message = decode<GuestMessage>(data)
    if (!message || !this.guests.has(guest)) return
    guest.lastSeen = Date.now()

    if (message.t === 'hello') {
      this.welcome(guest, message)
      return
    }
    const { id } = guest
    if (!id) return

    if (guest.silent) {
      guest.silent = false
      this.room.setOnline(id, true)
      this.sync(guest)
    }

    switch (message.t) {
      case 'ping':
        this.send(guest, { t: 'pong', at: message.at, now: Date.now() })
        break
      case 'action':
        if (typeof message.id !== 'number') break
        this.room.dispatchOnce(id, message.id, message.a, message.n)
        this.send(guest, { t: 'ack', id: message.id })
        break
      case 'profile':
        this.room.setProfile(id, message.profile)
        this.askPhoto(guest)
        break
      case 'want':
        this.lendPhotos(guest, message.marks)
        break
      case 'photo':
        this.receivePhoto(id, message.data)
        break
      case 'live':
        this.live(message.d, id)
        this.events.onLive(message.d, id)
        break
      case 'resync':
        this.sync(guest)
        break
      case 'bye':
        this.guests.delete(guest)
        this.room.leave(id)
        guest.conn.close()
        break
    }
  }

  private welcome(guest: Guest, hello: Extract<GuestMessage, { t: 'hello' }>): void {
    if (hello.v !== PROTOCOL) {
      this.refuse(guest, { t: 'reject', reason: 'version' })
      return
    }
    if (typeof hello.session !== 'string' || hello.session.length < 8) return
    const result = this.room.join(hello.session, hello.profile)
    if (!result.ok) {
      this.refuse(guest, { t: 'reject', reason: result.reason })
      return
    }

    // Une seule connexion par joueur : la nouvelle remplace l'ancienne.
    for (const other of this.guests) {
      if (other !== guest && other.id === result.id) this.refuse(other, { t: 'replaced' })
    }
    guest.id = result.id
    guest.sent = toJson(this.room.snapshot(result.id))
    this.send(guest, {
      t: 'welcome',
      ack: this.room.ackOf(result.id),
      now: Date.now(),
      state: guest.sent,
    })
    this.askPhoto(guest)
  }

  // ─── Selfies ───────────────────────────────────────────────────────────

  /** Réclame le selfie d'un arrivant, sauf si on l'a déjà. */
  private askPhoto(guest: Guest): void {
    const mark = guest.id && this.room.photoOf(guest.id)
    if (mark && !this.album.has(mark)) this.send(guest, { t: 'want', marks: [mark] })
  }

  /** L'image doit être celle que le joueur a annoncée dans son profil. */
  private receivePhoto(id: PlayerId, data: unknown): void {
    const mark = this.room.photoOf(id)
    if (!mark || !isPhoto(data) || photoMark(data) !== mark) return
    this.album.add(mark, data)
    for (const guest of this.guests) {
      if (guest.owed.delete(mark)) this.send(guest, { t: 'photo', data })
    }
  }

  private lendPhotos(guest: Guest, marks: unknown): void {
    if (!Array.isArray(marks)) return
    for (const mark of marks.slice(0, MAX_MEMBERS * 2)) {
      if (!isMark(mark)) continue
      const data = this.album.get(mark)
      if (data) this.send(guest, { t: 'photo', data })
      else guest.owed.add(mark)
    }
  }

  private refuse(guest: Guest, message: HostMessage): void {
    this.send(guest, message)
    this.guests.delete(guest)
    setTimeout(() => guest.conn.close(), 400)
  }

  /** Coupe un joueur que l'hôte vient d'exclure. */
  kick(id: PlayerId): void {
    for (const guest of this.guests) {
      if (guest.id === id) this.refuse(guest, { t: 'reject', reason: 'exclu' })
    }
  }

  private checkSilence(): void {
    const now = Date.now()
    const gap = now - this.lastCheck
    this.lastCheck = now
    if (gap > 5_000) {
      // C'est l'hôte qui dormait : les silences mesurés ne veulent rien dire.
      this.onWake()
      return
    }
    for (const guest of this.guests) {
      const quiet = now - guest.lastSeen
      if (!guest.id) {
        if (quiet > 15_000) this.drop(guest)
      } else if (!guest.silent && quiet > BEAT.guestSilent) {
        guest.silent = true
        if (!this.guestOf(guest.id)) this.room.setOnline(guest.id, false)
      } else if (quiet > 60_000) {
        this.drop(guest)
      }
    }
  }

  // ─── Diffusion ─────────────────────────────────────────────────────────

  private sync(guest: Guest): void {
    if (!guest.id) return
    guest.sent = toJson(this.room.snapshot(guest.id))
    this.send(guest, { t: 'sync', state: guest.sent })
  }

  /** Regroupe les changements d'un même instant en un seul envoi. */
  broadcast(): void {
    if (this.flushQueued) return
    this.flushQueued = true
    queueMicrotask(() => {
      this.flushQueued = false
      for (const guest of this.guests) this.flush(guest)
    })
  }

  private flush(guest: Guest): void {
    if (!guest.id || guest.silent || !guest.conn.open) return
    const next = toJson(this.room.snapshot(guest.id))
    const ops = diff(guest.sent, next)
    if (ops.length === 0) return
    guest.sent = next
    this.send(guest, { t: 'patch', ops })
  }

  live(data: unknown, from: PlayerId): void {
    for (const guest of this.guests) {
      if (guest.id && guest.id !== from && !guest.silent) {
        this.send(guest, { t: 'live', from, d: data })
      }
    }
  }
}
