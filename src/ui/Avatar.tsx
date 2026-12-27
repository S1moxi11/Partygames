import type { CSSProperties } from 'react'
import type { Player } from '@/core/engine'
import type { Profile } from '@/core/players'
import { cx } from '@/lib/cx'
import { usePhotos } from '@/store/photos'

const SIZES = {
  xs: 'size-7 text-sm ring-[1.5px]',
  sm: 'size-10 text-xl ring-2',
  md: 'size-13 text-[1.75rem] ring-2',
  lg: 'size-20 text-[2.75rem] ring-[3px]',
  xl: 'size-32 text-[4.5rem] ring-4 low:size-24 low:text-[3.375rem]',
} as const

interface Props {
  player: Pick<Profile, 'avatar' | 'color' | 'photo'>
  size?: keyof typeof SIZES
  dim?: boolean
  className?: string
}

/** Portrait cerclé de la couleur du joueur. L'avatar tient lieu de photo absente ou en route. */
export function Avatar({ player, size = 'md', dim, className }: Props) {
  const photo = usePhotos(({ images }) => (player.photo ? images[player.photo] : undefined))
  return (
    <span
      aria-hidden
      style={{ '--c': player.color } as CSSProperties}
      className={cx(
        'relative grid shrink-0 place-items-center rounded-full leading-none',
        'bg-[color-mix(in_oklab,var(--c)_30%,var(--color-night-2))] ring-[var(--c)]',
        SIZES[size],
        dim && 'opacity-40 grayscale',
        className,
      )}
    >
      {photo ? (
        <img
          src={photo}
          alt=""
          draggable={false}
          className="pointer-events-none size-full rounded-full object-cover"
        />
      ) : (
        player.avatar
      )}
    </span>
  )
}

/** Pastille « avatar + nom », lisible dans une phrase ou une liste. */
export function PlayerTag({ player, dim }: { player: Player; dim?: boolean }) {
  return (
    <span className={cx('inline-flex min-w-0 items-center gap-2', dim && 'opacity-50')}>
      <Avatar player={player} size="xs" />
      <span className="truncate font-semibold">{player.name}</span>
    </span>
  )
}

/** Rangée d'avatars qui se chevauchent. */
export function AvatarStack({ players, max = 8 }: { players: Player[]; max?: number }) {
  const shown = players.slice(0, max)
  const hidden = players.length - shown.length
  return (
    <span className="flex items-center">
      {shown.map((player, i) => (
        <Avatar key={player.id} player={player} size="sm" className={i > 0 ? '-ml-2.5' : ''} />
      ))}
      {hidden > 0 && <span className="ml-2 font-semibold text-ink-2">+{hidden}</span>}
    </span>
  )
}
