import { useState, type CSSProperties, type ReactNode } from 'react'
import type { PlayMode, Player, PlayerId } from '@/core/engine'
import { findPlayer } from '@/core/players'
import { Avatar } from './Avatar'
import { Button } from './Button'
import { BoardStage, Stage, Title } from './layout'
import { PlayerPicker, WaitingFor } from './people'

interface SecretVoteProps {
  title: string
  sub?: string
  mode: PlayMode
  players: Player[]
  /** Joueurs pour lesquels on peut voter. */
  candidates: Player[]
  me: PlayerId | null
  /** Le joueur a-t-il le droit de vote ? */
  canVote: boolean
  myVote: PlayerId | null
  waiting: readonly PlayerId[]
  host: boolean
  onVote(target: PlayerId): void
  onForce(): void
  /** Pièce à conviction, carrée, au-dessus de la grille, où chacun a sa couleur. */
  evidence?: ReactNode
  /** Sa légende, une fois la grille partie. */
  caption?: ReactNode
  /** Rappels ou actions sous la grille. */
  children?: ReactNode
}

/** Écran de vote, avec ou sans pièce à conviction. */
function Booth({
  title,
  evidence,
  footer,
  children,
}: Pick<SecretVoteProps, 'evidence' | 'children'> & {
  title: ReactNode
  footer: ReactNode
}) {
  if (!evidence) {
    return (
      <Stage footer={footer}>
        {title}
        {children}
      </Stage>
    )
  }
  return (
    // Elle rétrécit pour laisser les visages visibles, mais reste lisible.
    <BoardStage footer={footer} above={title} board={evidence} min="min-h-36" max="max-h-80">
      <div className="mt-3.5">{children}</div>
    </BoardStage>
  )
}

/** Vote secret : on choisit, on confirme, puis on attend les autres. */
export function SecretVote({
  title,
  sub,
  mode,
  players,
  candidates,
  me,
  canVote,
  myVote,
  waiting,
  host,
  onVote,
  onForce,
  evidence,
  caption,
  children,
}: SecretVoteProps) {
  const [choice, setChoice] = useState<PlayerId | null>(null)
  const [editing, setEditing] = useState(false)

  if (!canVote || (myVote !== null && !editing)) {
    return (
      <Stage
        center
        footer={
          myVote !== null && (
            <Button
              tone="ghost"
              onClick={() => {
                setChoice(myVote)
                setEditing(true)
              }}
            >
              Changer mon vote
            </Button>
          )
        }
      >
        <Title sub={myVote ? `Tu as choisi ${findPlayer(players, myVote).name}.` : undefined}>
          {myVote ? 'À voté' : title}
        </Title>
        <WaitingFor
          waiting={waiting}
          players={players}
          me={me}
          host={host}
          onForce={onForce}
          label="On attend le vote de"
        />
        {evidence && (
          <div className="mt-6">
            <div className="mx-auto mb-3 max-w-[min(100%,38vh)]">{evidence}</div>
            {caption}
          </div>
        )}
        {children}
      </Stage>
    )
  }

  return (
    <Booth
      title={
        <Title sub={sub ?? (mode === 'local' ? 'Personne ne verra ton choix.' : undefined)}>
          {title}
        </Title>
      }
      evidence={evidence}
      footer={
        <Button
          size="lg"
          disabled={choice === null}
          onClick={() => {
            if (choice === null) return
            onVote(choice)
            setEditing(false)
          }}
        >
          {choice ? `Voter pour ${findPlayer(players, choice).name}` : 'Choisis quelqu’un'}
        </Button>
      }
    >
      <PlayerPicker
        players={candidates.filter((player) => player.id !== me)}
        selected={choice ? [choice] : []}
        onPick={setChoice}
        tinted={Boolean(evidence)}
      />
      {children}
    </Booth>
  )
}

interface HandVoteProps {
  title: string
  sub: string
  candidates: Player[]
  /** Plusieurs personnes peuvent être désignées. */
  multiple?: boolean
  /** Bouton « personne ». */
  noneLabel: string
  confirmLabel(names: Player[]): string
  onConfirm(targets: PlayerId[]): void
  evidence?: ReactNode
}

/** Vote à main levée : la tablée tranche, le téléphone enregistre. */
export function HandVote({
  title,
  sub,
  candidates,
  multiple = false,
  noneLabel,
  confirmLabel,
  onConfirm,
  evidence,
}: HandVoteProps) {
  const [picked, setPicked] = useState<PlayerId[]>([])
  const toggle = (id: PlayerId) => {
    if (picked.includes(id)) setPicked(picked.filter((item) => item !== id))
    else setPicked(multiple ? [...picked, id] : [id])
  }
  return (
    <Booth
      title={<Title sub={sub}>{title}</Title>}
      evidence={evidence}
      footer={
        <>
          <Button size="lg" disabled={picked.length === 0} onClick={() => onConfirm(picked)}>
            {picked.length > 0
              ? confirmLabel(candidates.filter((player) => picked.includes(player.id)))
              : 'Désignez quelqu’un'}
          </Button>
          <Button tone="ghost" onClick={() => onConfirm([])}>
            {noneLabel}
          </Button>
        </>
      }
    >
      <PlayerPicker
        players={candidates}
        selected={picked}
        onPick={toggle}
        tinted={Boolean(evidence)}
      />
    </Booth>
  )
}

/** Répartition des voix, en barres qui se remplissent. */
export function VoteBars({
  counts,
  players,
  total,
  percent = false,
}: {
  counts: Record<PlayerId, number>
  players: Player[]
  total: number
  percent?: boolean
}) {
  const rows = Object.entries(counts).sort(([, a], [, b]) => b - a)
  return (
    <ul className="flex w-full flex-col gap-2.5">
      {rows.map(([id, count], index) => {
        const player = findPlayer(players, id)
        const share = total > 0 ? count / total : 0
        return (
          <li key={id} className="flex items-center gap-3">
            <Avatar player={player} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate font-semibold">{player.name}</span>
                <span className="font-bold tabular-nums">
                  {percent ? `${Math.round(share * 100)} %` : `${count} voix`}
                </span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="vote-bar h-full origin-left rounded-full"
                  style={
                    {
                      background: player.color,
                      width: `${share * 100}%`,
                      animationDelay: `${index * 140}ms`,
                    } as CSSProperties
                  }
                />
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
