import { Eye } from 'lucide-react'
import { countProblem } from '@/games/count'
import { GAMES } from '@/games/registry'
import { useGame } from '@/games/useGame'
import type { MatchView, Snapshot } from '@/net/protocol'
import { playAgain, roomLive, roomNow, sendAction, stopGame } from '@/store/room'
import { toast } from '@/store/toast'
import { GameBoundary, GameLoading, GameMenu } from '@/ui/GameFrame'
import { TopBar, useAccent } from '@/ui/layout'
import { Invite } from './Invite'
import { LinkBanner } from './LinkBanner'

interface Props {
  snapshot: Snapshot
  match: MatchView
  host: boolean
  onLeave(): void
}

/** Partie en cours, chacun sur son téléphone. */
export function OnlineMatch({ snapshot, match, host, onLeave }: Props) {
  const game = GAMES[match.game]
  const { module, failed, retry } = useGame(match.game)
  useAccent(game.accent)

  const playing = match.players.some((player) => player.id === snapshot.you)
  const again = () => {
    const present = snapshot.members.filter((member) => member.online).length
    const problem = countProblem(match.game, present)
    if (problem) toast(problem)
    else playAgain()
  }

  return (
    <div className="flex h-full flex-col">
      <TopBar
        left={
          <GameMenu
            game={game}
            onStop={host ? stopGame : undefined}
            onLeave={onLeave}
            leaveLabel={host ? 'Fermer le salon' : 'Quitter le salon'}
          >
            <Invite code={snapshot.code} />
          </GameMenu>
        }
        title={game.name}
      />
      <LinkBanner />
      {!playing && (
        <div className="px-safe shrink-0">
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-white/8 px-4 py-2 text-center text-base text-ink-2">
            <Eye className="size-4.5 shrink-0" />
            <span className="text-balance">Tu regardes : tu joues à la prochaine manche.</span>
          </div>
        </div>
      )}
      {module ? (
        <GameBoundary key={match.n} onLeave={onLeave}>
          <module.Screen
            view={match.view}
            me={playing ? snapshot.you : null}
            mode="online"
            match={`${snapshot.code}/${match.n}`}
            host={host}
            players={match.players}
            send={sendAction}
            now={roomNow}
            live={roomLive}
            again={again}
            exit={stopGame}
          />
        </GameBoundary>
      ) : (
        <GameLoading failed={failed} retry={retry} />
      )}
    </div>
  )
}
