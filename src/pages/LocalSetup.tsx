import { BookOpen, Camera, Pencil } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { hasFace } from '@/core/players'
import { countProblem } from '@/games/count'
import { GAMES } from '@/games/registry'
import { isGameId } from '@/games/types'
import { useGame } from '@/games/useGame'
import { useConfig } from '@/store/configs'
import { localScores, resetLocalScores, startLocal } from '@/store/local'
import { activePlayers, useRoster } from '@/store/players'
import { toast } from '@/store/toast'
import { AvatarStack } from '@/ui/Avatar'
import { Button, IconButton } from '@/ui/Button'
import { GameLoading } from '@/ui/GameFrame'
import { Rules } from '@/ui/GameParts'
import { Page, SectionTitle } from '@/ui/layout'
import { Roster, RosterSelfies } from '@/ui/Roster'
import { Sheet } from '@/ui/Sheet'

/** Réglages d'une partie sur un seul téléphone. */
export function LocalSetup() {
  const { id: param } = useParams()
  const id = isGameId(param) && GAMES[param].modes.includes('local') ? param : null
  const navigate = useNavigate()
  const roster = useRoster((state) => state.players)
  const players = useMemo(() => activePlayers(roster), [roster])
  const { module, failed, retry } = useGame(id)
  const [config, setConfig] = useConfig(id, module, players, 'local')
  const [sheet, setSheet] = useState<'joueurs' | 'regles' | 'selfies' | null>(null)
  const [busy, setBusy] = useState(false)
  const [scored, setScored] = useState(
    () => id !== null && Object.values(localScores(id)).some((score) => score > 0),
  )

  if (!id) return <Navigate to="/telephone" replace />
  const game = GAMES[id]
  const problem =
    countProblem(id, players.length) ?? module?.problem?.(config, players, 'local') ?? null
  const posed = roster.every((player) => !player.active || hasFace(player))

  const launch = async () => {
    setBusy(true)
    try {
      await startLocal(id, config, players)
      void navigate('/partie')
    } catch {
      toast('La partie n’a pas pu démarrer')
      setBusy(false)
    }
  }

  return (
    <Page
      back
      accent={game.accent}
      title={game.name}
      actions={
        <IconButton label="Règles" onClick={() => setSheet('regles')}>
          <BookOpen className="size-5.5" />
        </IconButton>
      }
      footer={
        <>
          {problem && <p className="text-center text-warn">{problem}</p>}
          {posed || problem ? (
            <Button size="lg" disabled={!module || problem !== null || busy} onClick={launch}>
              Lancer la partie
            </Button>
          ) : (
            <Button size="lg" icon={<Camera />} onClick={() => setSheet('selfies')}>
              Les selfies d’abord
            </Button>
          )}
        </>
      }
    >
      <button
        type="button"
        className="glass flex min-h-18 w-full items-center gap-3 rounded-3xl px-4 text-left"
        onClick={() => setSheet('joueurs')}
      >
        <span className="flex-1">
          {players.length > 0 ? (
            <AvatarStack players={players} max={7} />
          ) : (
            <span className="text-lg font-semibold">
              {game.nameless ? 'Ajouter des prénoms (facultatif)' : 'Ajouter les joueurs'}
            </span>
          )}
        </span>
        <Pencil className="size-5 text-ink-2" />
      </button>

      <SectionTitle>Réglages</SectionTitle>
      {module && config !== null ? (
        <module.Settings config={config} onChange={setConfig} players={players} mode="local" />
      ) : (
        <GameLoading failed={failed} retry={retry} />
      )}

      {scored && (
        <Button
          tone="ghost"
          size="sm"
          className="mt-4"
          onClick={() => {
            resetLocalScores(id)
            setScored(false)
            toast('Scores remis à zéro')
          }}
        >
          Remettre les scores à zéro
        </Button>
      )}

      <Sheet
        open={sheet === 'joueurs'}
        onClose={() => setSheet(null)}
        title="Qui joue ?"
        footer={<Button onClick={() => setSheet(null)}>C’est bon</Button>}
      >
        <Roster />
      </Sheet>
      <Sheet open={sheet === 'regles'} onClose={() => setSheet(null)} title="Règles">
        <Rules game={game} />
      </Sheet>
      <RosterSelfies open={sheet === 'selfies'} onClose={() => setSheet(null)} />
    </Page>
  )
}
