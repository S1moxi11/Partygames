import { Camera } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { hasFace } from '@/core/players'
import { GAMES } from '@/games/registry'
import { isGameId } from '@/games/types'
import { supportsWebRTC } from '@/net/peer'
import { useProfile } from '@/store/players'
import { openRoom, useRoom } from '@/store/room'
import { Button } from '@/ui/Button'
import { Page, Title } from '@/ui/layout'
import { ProfileForm } from '@/ui/ProfileForm'

export function CreateRoom() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { profile, setProfile } = useProfile()
  // Déjà hôte en arrivant ici : on retourne au salon ouvert plutôt que d'en refaire un.
  const [hosting] = useState(() => useRoom.getState().role === 'hote')
  const [camera, setCamera] = useState(false)
  const wanted = params.get('jeu')
  const game = isGameId(wanted) ? wanted : null
  if (hosting) return <Navigate to="/salon" replace />

  const posed = hasFace(profile)
  const ready = profile.name.trim() !== '' && supportsWebRTC()
  const open = () => {
    if (!ready) return
    if (!posed) {
      setCamera(true)
      return
    }
    openRoom(profile, game)
    void navigate('/salon', { replace: true })
  }

  return (
    <Page
      back
      accent={game ? GAMES[game].accent : undefined}
      footer={
        <Button size="lg" disabled={!ready} icon={!posed && <Camera />} onClick={open}>
          {posed ? 'Ouvrir le salon' : 'Prendre mon selfie'}
        </Button>
      }
    >
      <Title sub="Les autres te rejoignent avec un code, depuis leur téléphone.">Ton salon</Title>
      {!supportsWebRTC() && <NoWebRtc />}
      <ProfileForm
        value={profile}
        onChange={setProfile}
        onSubmit={open}
        autoFocus={profile.name === ''}
        camera={camera}
        onCamera={setCamera}
      />
    </Page>
  )
}

export function NoWebRtc() {
  return (
    <p role="alert" className="mb-5 rounded-2xl bg-bad/15 p-4 text-ink">
      Ce navigateur bloque les connexions entre téléphones. Ouvre PartyGames dans Safari ou Chrome.
    </p>
  )
}
