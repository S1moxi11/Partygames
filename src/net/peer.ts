import type { Peer, PeerOptions } from 'peerjs'
import { randomId } from '@/core/random'

const ROOM_PREFIX = 'partygames-fr-'

/** Identifiant PeerJS de l'hôte, déduit du code affiché à l'écran. */
export function roomPeerId(code: string): string {
  return `${ROOM_PREFIX}${code.toLowerCase()}`
}

const env = import.meta.env

function peerOptions(token?: string): PeerOptions {
  const options: PeerOptions = {
    debug: 0,
    config: {
      iceServers: [
        { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
        // Relais fournis par PeerJS, pour les réseaux qui bloquent le direct.
        {
          urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'],
          username: 'peerjs',
          credential: 'peerjsp',
        },
      ],
      sdpSemantics: 'unified-plan',
    },
  }
  if (token) options.token = token
  if (env.VITE_PEER_HOST) {
    options.host = env.VITE_PEER_HOST
    options.port = Number(env.VITE_PEER_PORT ?? 9000)
    options.path = env.VITE_PEER_PATH ?? '/'
    options.secure = env.VITE_PEER_SECURE === 'true'
  }
  return options
}

/** PeerJS n'est téléchargé que pour jouer à plusieurs téléphones. */
export async function createPeer(id?: string, token?: string): Promise<Peer> {
  const { Peer } = await import('peerjs')
  return new Peer(id ?? `pg-${randomId(16)}`, peerOptions(token))
}

export function supportsWebRTC(): boolean {
  return typeof RTCPeerConnection === 'function' && 'createDataChannel' in RTCPeerConnection.prototype
}
