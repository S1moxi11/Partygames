import { Radio, Smartphone } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { GAMES } from '@/games/registry'
import { isGameId } from '@/games/types'
import { selectGame, useRoom } from '@/store/room'
import { Button } from '@/ui/Button'
import { GameBadges, Rules } from '@/ui/GameParts'
import { Card, Page } from '@/ui/layout'
import { GameIcon } from '@/ui/neon'

/** Fiche d'un jeu : les règles, puis le choix du mode. */
export function Game() {
  const { id } = useParams()
  const navigate = useNavigate()
  const room = useRoom((state) => (state.role === 'hote' ? state.code : null))
  if (!isGameId(id)) return <Navigate to="/" replace />

  const game = GAMES[id]
  const local = game.modes.includes('local')
  const online = game.modes.includes('online')

  const playOnline = () => {
    if (room) {
      selectGame(id)
      void navigate('/salon')
    } else {
      void navigate(`/salon/nouveau?jeu=${id}`)
    }
  }

  return (
    <Page
      back
      accent={game.accent}
      footer={
        <div className={local && online ? 'grid grid-cols-2 gap-2.5 flat:grid-cols-1' : ''}>
          {local && (
            <Button
              tone={online ? 'glass' : 'accent'}
              size="lg"
              className="px-2! text-lg!"
              icon={<Smartphone className="size-5.5" />}
              onClick={() => navigate(`/telephone/${id}`)}
            >
              1 téléphone
            </Button>
          )}
          {online && (
            <Button
              size="lg"
              className="px-2! text-lg!"
              icon={<Radio className="size-5.5" />}
              onClick={playOnline}
            >
              {room ? `Salon ${room}` : 'Multi-tel'}
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col items-center text-center">
        <GameIcon game={id} className="size-36" />
        <h1 className="neon mt-1 animate-flicker text-[2.5rem] leading-tight">{game.name}</h1>
        <p className="mt-2 max-w-[30ch] text-lg text-ink-2">{game.tagline}</p>
        <GameBadges game={game} className="mt-4 justify-center" />
      </div>
      <Card className="mt-6">
        <Rules game={game} />
      </Card>
    </Page>
  )
}
