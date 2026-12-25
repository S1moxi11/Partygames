import { Clock, Smartphone, Users } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import type { GameInfo } from '@/games/registry'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Badge } from './layout'
import { GameIcon } from './neon'

interface BadgesProps {
  game: GameInfo
  /** Version resserrée, pour les cartes de la grille. */
  compact?: boolean
  className?: string
}

export function GameBadges({ game, compact, className }: BadgesProps) {
  const size = compact ? 'px-2! text-[0.78rem]!' : ''
  return (
    <span className={cx('flex flex-wrap', compact ? 'gap-1' : 'gap-1.5', className)}>
      {game.modes.includes('local') && (
        <Badge className={size}>
          {!compact && <Smartphone size={13} />}1 tel
        </Badge>
      )}
      {game.modes.includes('online') && (
        <Badge className={size}>
          {!compact && (
            <>
              <Smartphone size={13} className="-mr-2" />
              <Smartphone size={13} />
            </>
          )}
          Multi-tel
        </Badge>
      )}
      <Badge className={size}>
        <Users size={13} /> {game.min} à {game.max}
      </Badge>
      <Badge className={size}>
        <Clock size={13} /> {game.duration}
      </Badge>
    </span>
  )
}

interface CardProps {
  game: GameInfo
  /** Pourquoi le jeu ne peut pas être lancé, le cas échéant. */
  blocked?: string | null
  /** Ouvre une page, ou exécute une action quand `to` est absent. */
  to?: string
  onPick?: () => void
}

/** Enseigne d'un jeu dans la grille. */
export function GameCard({ game, blocked, to, onPick }: CardProps) {
  const common = {
    style: { '--accent': game.accent } as CSSProperties,
    className: cx(
      'glass relative flex min-w-0 flex-col gap-2.5 overflow-hidden rounded-[28px] p-3.5',
      'transition-transform duration-100 active:scale-[0.97]',
      blocked && 'opacity-45',
    ),
    onClick: () => {
      play('tap')
      buzz('tap')
      onPick?.()
    },
  }
  const content = (
    <>
      <span className="absolute -top-10 left-1/2 size-40 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--accent)_34%,transparent),transparent_70%)]" />
      <GameIcon game={game.id} className="relative mx-auto size-20" />
      <span className="relative text-center text-lg leading-tight font-bold">{game.name}</span>
      {blocked ? (
        <span className="relative text-center text-sm text-balance text-ink-2">{blocked}</span>
      ) : (
        <GameBadges game={game} compact className="relative mt-auto justify-center" />
      )}
    </>
  )
  return to ? (
    <Link to={to} {...common}>
      {content}
    </Link>
  ) : (
    <button type="button" {...common}>
      {content}
    </button>
  )
}

export function Rules({ game }: { game: GameInfo }) {
  return (
    <ol className="flex flex-col gap-4">
      {game.rules.map((rule, index) => (
        <li key={rule.title} className="flex gap-3.5">
          <span className="neon w-7 shrink-0 text-center text-2xl leading-7">{index + 1}</span>
          <div>
            <h3 className="font-bold">{rule.title}</h3>
            <p className="text-ink-2">{rule.text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
