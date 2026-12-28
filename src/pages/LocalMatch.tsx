import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { findPlayer } from '@/core/players'
import { GAMES } from '@/games/registry'
import type { LiveChannel } from '@/games/types'
import { useWakeLock } from '@/lib/wakeLock'
import { replayLocal, resumeLocal, sendLocal, stopLocal, takePhone, useLocal } from '@/store/local'
import { GameBoundary, GameMenu } from '@/ui/GameFrame'
import { Spinner, TopBar, useAccent } from '@/ui/layout'
import { PassScreen } from '@/ui/secret'

/** Sur un seul téléphone, personne d'autre n'écoute. */
const silence: LiveChannel = { send: () => {}, subscribe: () => () => {} }

export function LocalMatch() {
  const navigate = useNavigate()
  const { match, view, handoff, holder } = useLocal()
  const [missing, setMissing] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const game = match && GAMES[match.data.game]
  useAccent(game?.accent)
  useWakeLock(match !== null)

  useEffect(() => {
    if (match || leaving) return
    let stale = false
    resumeLocal().then(
      (found) => !found && !stale && setMissing(true),
      () => !stale && setMissing(true),
    )
    return () => {
      stale = true
    }
  }, [match, leaving])

  if (leaving) return null
  if (missing && !match) return <Navigate to="/telephone" replace />
  if (!match || !game || !view) return <Spinner label="Reprise de la partie…" />

  const { n, players } = match.data
  const leave = (to: string) => {
    setLeaving(true)
    stopLocal()
    void navigate(to, { replace: true })
  }

  return (
    <div className="flex h-full flex-col">
      <TopBar
        left={
          <GameMenu
            game={game}
            leaveLabel="Quitter la partie"
            onStop={() => leave('/telephone')}
            onLeave={() => leave('/')}
          />
        }
        title={game.name}
      />
      <GameBoundary key={n} onLeave={() => leave('/')}>
        {handoff && holder === null ? (
          <PassScreen
            key={handoff.key}
            player={findPlayer(players, handoff.to)}
            why={handoff.why}
            onReady={takePhone}
          />
        ) : (
          <match.module.Screen
            // Rien ne doit survivre d'un joueur à l'autre, pas même une carte retournée.
            key={handoff?.key ?? 'table'}
            view={view}
            me={holder}
            mode="local"
            match={`local/${n}`}
            host
            players={players}
            send={sendLocal}
            now={Date.now}
            live={silence}
            again={replayLocal}
            exit={() => leave('/telephone')}
          />
        )}
      </GameBoundary>
    </div>
  )
}
