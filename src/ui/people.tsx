import { Check, Crown } from 'lucide-react'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { Player, PlayerId, Scores } from '@/core/engine'
import { findPlayer, listNames } from '@/core/players'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from './Avatar'
import { Button } from './Button'

interface PickerProps {
  players: Player[]
  selected: readonly PlayerId[]
  onPick(id: PlayerId): void
  /** Joueurs visibles mais non sélectionnables. */
  disabled?: readonly PlayerId[]
  /** Détail sous le nom. */
  detail?(id: PlayerId): ReactNode
  /** Chaque case prend la couleur de la personne : elle sert de légende. */
  tinted?: boolean
}

/** Grille de visages : on touche une personne pour la désigner. */
export function PlayerPicker({
  players,
  selected,
  onPick,
  disabled = [],
  detail,
  tinted,
}: PickerProps) {
  const roomy = players.length <= 4
  return (
    <div className="@container">
      <div
        className={cx(
          'grid gap-2.5 flat:@min-[29rem]:grid-cols-[repeat(var(--n),minmax(0,1fr))]',
          roomy ? 'grid-cols-2' : 'grid-cols-3',
        )}
        style={{ '--n': Math.min(4, players.length) } as CSSProperties}
      >
        {players.map((player) => {
          const on = selected.includes(player.id)
          return (
            <button
              key={player.id}
              type="button"
              aria-pressed={on}
              disabled={disabled.includes(player.id)}
              style={{ '--c': player.color } as CSSProperties}
              className={cx(
                'relative flex min-h-28 min-w-0 flex-col items-center justify-center gap-2 rounded-3xl border-2 px-1.5 py-3 low:min-h-24 low:gap-1.5 low:py-2',
                'transition-[transform,background-color,border-color] active:scale-95 disabled:opacity-30',
                on ? 'border-[var(--c)]' : 'border-transparent',
                tinted
                  ? on
                    ? 'bg-[color-mix(in_oklab,var(--c)_48%,transparent)]'
                    : 'bg-[color-mix(in_oklab,var(--c)_22%,transparent)]'
                  : on
                    ? 'bg-[color-mix(in_oklab,var(--c)_26%,transparent)]'
                    : 'bg-white/7',
              )}
              onClick={() => {
                play('tap')
                buzz('tap')
                onPick(player.id)
              }}
            >
              {on && (
                <span className="absolute top-2 right-2 grid size-6 animate-pop place-items-center rounded-full bg-[var(--c)] text-night">
                  <Check className="size-4" strokeWidth={3.5} />
                </span>
              )}
              <Avatar player={player} size={roomy ? 'lg' : 'md'} />
              <span className="w-full truncate text-center text-base font-semibold @max-[22rem]:text-[0.8125rem] @max-[22rem]:tracking-tight">
                {player.name}
              </span>
              {detail && <span className="text-sm text-ink-2">{detail(player.id)}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

interface WaitingProps {
  waiting: readonly PlayerId[]
  players: Player[]
  me: PlayerId | null
  host: boolean
  onForce(): void
  /** Ce que font les joueurs attendus. */
  label?: string
}

/** Qui a fini, qui fait patienter les autres. */
export function WaitingFor({ waiting, players, me, host, onForce, label }: WaitingProps) {
  // Laisse d'abord sa chance à tout le monde avant de proposer de passer outre.
  const [impatient, setImpatient] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setImpatient(true), 6_000)
    return () => clearTimeout(id)
  }, [])

  const names = waiting.filter((id) => id !== me).map((id) => findPlayer(players, id).name)
  const who = names.length > 3 ? `${names.length} joueurs` : listNames(names)
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <div className="flex max-w-80 flex-wrap justify-center gap-2.5">
        {players.map((player) => {
          const done = !waiting.includes(player.id)
          return (
            <span key={player.id} className="relative">
              <Avatar player={player} dim={!done} className={done ? '' : 'animate-breathe'} />
              {done && (
                <span className="absolute -right-0.5 -bottom-0.5 grid size-5 animate-pop place-items-center rounded-full bg-good text-night">
                  <Check className="size-3.25" strokeWidth={4} />
                </span>
              )}
            </span>
          )
        })}
      </div>
      {names.length > 0 && (
        <p role="status" className="text-lg text-ink-2">
          {label ?? 'On attend'} <strong className="text-ink">{who}</strong>
        </p>
      )}
      {host && impatient && names.length > 0 && (
        <Button tone="glass" size="sm" block={false} onClick={onForce}>
          Continuer sans attendre
        </Button>
      )}
    </div>
  )
}

interface ScoreBoardProps {
  players: Player[]
  scores: Scores
  gained?: Scores
  /** Unité affichée après le score. Des points par défaut. */
  unit?: string
}

export function ScoreBoard({ players, scores, gained = {}, unit }: ScoreBoardProps) {
  const score = (id: PlayerId) => scores[id] ?? 0
  const sorted = [...players].sort((a, b) => score(b.id) - score(a.id))
  const best = Math.max(0, ...sorted.map((player) => score(player.id)))
  return (
    <ol className="flex flex-col gap-2">
      {sorted.map((player, index) => {
        const total = score(player.id)
        const rank = sorted.findIndex((other) => score(other.id) === total) + 1
        const plus = gained[player.id] ?? 0
        return (
          <li
            key={player.id}
            className="flex min-h-14 animate-rise items-center gap-3 rounded-2xl bg-white/7 px-3"
            style={{ animationDelay: `${index * 55}ms` }}
          >
            <span className="grid w-6 place-items-center font-bold text-ink-3">
              {total === best && best > 0 ? <Crown className="size-5 text-warn" /> : rank}
            </span>
            <Avatar player={player} size="sm" />
            <span className="min-w-0 flex-1 truncate font-semibold">{player.name}</span>
            {plus > 0 && <span className="font-bold text-good">+{plus}</span>}
            <span className="min-w-14 text-right text-lg font-bold tabular-nums">
              {total}{' '}
              <span className="text-sm font-medium text-ink-3">
                {unit ?? (total > 1 ? 'pts' : 'pt')}
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

interface EndActionsProps {
  host: boolean
  again(): void
  exit(): void
  againLabel?: string
}

/** Suite de la soirée : seul l'animateur décide. */
export function EndActions({ host, again, exit, againLabel = 'Rejouer' }: EndActionsProps) {
  if (!host) {
    return (
      <p className="py-3 text-center text-ink-2">L’hôte choisit la suite…</p>
    )
  }
  return (
    <>
      <Button size="lg" onClick={again}>
        {againLabel}
      </Button>
      <Button tone="ghost" onClick={exit}>
        Changer de jeu
      </Button>
    </>
  )
}
