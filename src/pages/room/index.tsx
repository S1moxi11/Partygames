import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { useWakeLock } from '@/lib/wakeLock'
import type { MemberView, Snapshot } from '@/net/protocol'
import { leaveRoom, resumeRoom, retryJoin, useRoom } from '@/store/room'
import { toast } from '@/store/toast'
import { Button } from '@/ui/Button'
import { Page, Spinner } from '@/ui/layout'
import { Linking } from './Linking'
import { Lobby } from './Lobby'
import { OnlineMatch } from './OnlineMatch'

/** Fins de connexion : ce qui s'est passé, et ce qu'on peut faire. */
const ENDINGS = {
  introuvable: {
    title: 'Salon introuvable',
    text: 'Aucun téléphone ne répond à ce code. Vérifie les lettres, et que PartyGames est bien ouvert chez l’hôte.',
    action: 'corriger',
  },
  ferme: { title: 'Salon fermé', text: 'L’hôte a mis fin à la soirée.', action: 'accueil' },
  exclu: { title: 'Fin de partie pour toi', text: 'L’hôte a libéré ta place.', action: 'accueil' },
  complet: { title: 'Salon complet', text: 'Seize joueurs, c’est le maximum.', action: 'accueil' },
  remplace: {
    title: 'Ouvert ailleurs',
    text: 'Ce salon vient d’être rouvert dans un autre onglet de ce téléphone.',
    action: 'reprendre',
  },
  hote: {
    title: 'C’est ton salon',
    text: 'Tu l’héberges déjà sur ce téléphone, dans un autre onglet.',
    action: 'accueil',
  },
  version: {
    title: 'Versions différentes',
    text: 'L’hôte et toi n’avez pas la même version de PartyGames. Rechargez l’application tous les deux.',
    action: 'recharger',
  },
  incompatible: {
    title: 'Navigateur non compatible',
    text: 'Il bloque les connexions entre téléphones. Ouvre PartyGames dans Safari ou Chrome.',
    action: 'accueil',
  },
} as const

export function RoomPage() {
  const { role, code, status, snapshot } = useRoom()
  const navigate = useNavigate()
  const [lost, setLost] = useState(false)
  useWakeLock(role !== null)
  useArrivals(snapshot)

  useEffect(() => {
    if (role) return
    let stale = false
    resumeRoom().then(
      (found) => !found && !stale && setLost(true),
      () => !stale && setLost(true),
    )
    return () => {
      stale = true
    }
  }, [role])

  const leave = () => {
    leaveRoom()
    void navigate('/', { replace: true })
  }

  if (!role) {
    return lost ? <Navigate to="/" replace /> : <Spinner label="Reprise du salon…" />
  }

  const ending = status && status in ENDINGS ? ENDINGS[status as keyof typeof ENDINGS] : null
  if (ending) {
    const { title, text, action } = ending
    return (
      <Page
        center
        footer={
          <>
            {action === 'corriger' && (
              <Button
                size="lg"
                onClick={() => {
                  leaveRoom()
                  void navigate('/rejoindre', { replace: true })
                }}
              >
                Corriger le code
              </Button>
            )}
            {action === 'corriger' && (
              <Button tone="glass" onClick={retryJoin}>
                Réessayer
              </Button>
            )}
            {action === 'reprendre' && (
              <Button size="lg" onClick={retryJoin}>
                Reprendre ici
              </Button>
            )}
            {action === 'recharger' && (
              <Button size="lg" onClick={() => location.reload()}>
                Recharger
              </Button>
            )}
            <Button tone={action === 'accueil' ? 'accent' : 'ghost'} onClick={leave}>
              Retour à l’accueil
            </Button>
          </>
        }
      >
        <h1 className="neon text-center text-4xl leading-tight">{title}</h1>
        <p className="mx-auto mt-4 max-w-[32ch] text-center text-lg text-ink-2">{text}</p>
      </Page>
    )
  }

  if (!snapshot) return <Connecting code={code} onCancel={leave} />

  return snapshot.match ? (
    <OnlineMatch snapshot={snapshot} match={snapshot.match} host={role === 'hote'} onLeave={leave} />
  ) : (
    <Lobby snapshot={snapshot} host={role === 'hote'} onLeave={leave} />
  )
}

function Connecting({ code, onCancel }: { code: string | null; onCancel(): void }) {
  return (
    <Page
      center
      footer={
        <Button tone="ghost" onClick={onCancel}>
          Annuler
        </Button>
      }
    >
      <Linking
        label={`Connexion au salon ${code ?? ''}…`}
        slow="C’est long. Certains Wi-Fi publics empêchent les téléphones de se parler : essaie avec les données mobiles ou un partage de connexion."
      />
    </Page>
  )
}

/** Annonce les arrivées, les coupures et les retours. */
function useArrivals(snapshot: Snapshot | null): void {
  const previous = useRef<MemberView[] | undefined>(undefined)
  const members = snapshot?.members
  const you = snapshot?.you
  // Au salon, la liste des présents suffit : un message cacherait le code à recopier.
  const playing = Boolean(snapshot?.match)
  useEffect(() => {
    const before = previous.current
    previous.current = members
    if (!before || !members) return
    const say = (text: string) => playing && toast(text)
    for (const member of members) {
      if (member.id === you) continue
      const old = before.find(({ id }) => id === member.id)
      if (!old) {
        play('join')
        buzz('good')
        say(`${member.name} entre dans le salon`)
      } else if (old.online && !member.online) {
        say(`${member.name} a perdu la connexion`)
      } else if (!old.online && member.online) {
        play('join')
        say(`${member.name} est de retour`)
      }
    }
    for (const old of before) {
      if (!members.some(({ id }) => id === old.id)) say(`${old.name} a quitté le salon`)
    }
  }, [members, you, playing])
}
