import { useEffect, type CSSProperties } from 'react'
import type { Player, PlayerId, Scores } from '@/core/engine'
import { findPlayer } from '@/core/players'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from './Avatar'

/** Places, de la première à la troisième. La troisième se dévoile d'abord. */
const PLACES = [
  { side: 'order-2 max-w-36 flex-[1.15]', delay: 1_700, face: 'size-24! text-[3.25rem]!' },
  { side: 'order-1 max-w-32 flex-1', delay: 900, face: '' },
  { side: 'order-3 max-w-32 flex-1', delay: 200, face: '' },
]

/** Marches : à égalité, on partage la même. */
const STEPS = [
  { height: 'h-24', color: '#ffc83d' },
  { height: 'h-16', color: '#cfd6e6' },
  { height: 'h-11', color: '#e8975a' },
]

/** Durée totale de la montée, pour enchaîner sans gâcher la surprise. */
export const PODIUM_MS = 2_300

interface Props {
  players: Player[]
  scores: Scores
}

/** Les trois meilleurs scores montent sur leur marche, l'un après l'autre. */
export function Podium({ players, scores }: Props) {
  const score = (id: PlayerId) => scores[id] ?? 0
  const top = Object.keys(scores)
    .filter((id) => score(id) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, PLACES.length)
  const count = top.length

  useEffect(() => {
    const timers = PLACES.slice(0, count).map(({ delay }, rank) =>
      setTimeout(() => {
        play(rank === 0 ? 'win' : 'reveal')
        buzz(rank === 0 ? 'good' : 'tap')
      }, delay),
    )
    return () => timers.forEach(clearTimeout)
  }, [count])

  return (
    <ol className="flex items-end justify-center gap-2 pt-3">
      {top.map((id, index) => {
        const { side, delay, face } = PLACES[index]!
        const player = findPlayer(players, id)
        const rank = top.findIndex((other) => score(other) === score(id))
        const { height, color } = STEPS[rank]!
        return (
          <li key={id} className={cx('min-w-0 overflow-hidden pt-1', side)}>
            <div
              className="flex animate-climb flex-col items-center"
              style={{ '--c': color, animationDelay: `${delay}ms` } as CSSProperties}
            >
              <Avatar player={player} size="lg" className={face} />
              <span className="mt-2 w-full truncate text-center font-bold max-[350px]:text-[0.8125rem] max-[350px]:tracking-tight">
                {player.name}
              </span>
              <span className="mb-2 text-sm text-ink-2 tabular-nums">
                {score(id)} {score(id) > 1 ? 'points' : 'point'}
              </span>
              <span
                className={cx(
                  'grid w-full place-items-center rounded-t-2xl bg-linear-to-b from-[var(--c)] to-[color-mix(in_oklab,var(--c)_55%,var(--color-night))] text-4xl font-extrabold text-night',
                  height,
                )}
              >
                {rank + 1}
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
