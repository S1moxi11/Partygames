import { Eye, EyeOff, Smartphone } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { Player } from '@/core/engine'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import type { GameId } from '@/games/types'
import { Avatar } from './Avatar'
import { Button } from './Button'
import { Cover } from './Cover'
import { Stage } from './layout'
import { GameIcon } from './neon'

interface FlipCardProps {
  open: boolean
  onFlip(open: boolean): void
  game: GameId
  /** Invitation au dos de la carte. */
  hint?: string
  children: ReactNode
  className?: string
}

/** Carte secrète : on la touche pour la retourner, dans un sens puis dans l'autre. */
export function FlipCard({
  open,
  onFlip,
  game,
  hint = 'Touche la carte pour la retourner',
  children,
  className,
}: FlipCardProps) {
  return (
    <button
      type="button"
      aria-pressed={open}
      aria-label={open ? 'Cacher la carte' : hint}
      className={cx('flip mx-auto block w-full max-w-76 flat:max-w-[calc(var(--pane-h)*1.45)]', className)}
      onClick={() => {
        play('flip')
        buzz('reveal')
        onFlip(!open)
      }}
    >
      <span className="flip-inner block aspect-[3/4] w-full flat:aspect-[1.45]" data-open={open}>
        <span className="flip-face absolute inset-0 flex flex-col items-center justify-center gap-6 rounded-4xl border border-accent/45 bg-[radial-gradient(circle_at_50%_30%,color-mix(in_oklab,var(--accent)_30%,var(--color-night-2)),var(--color-night-2)_72%)] p-6 shadow-[0_24px_60px_-24px_var(--accent)]">
          <span className="absolute inset-3 rounded-3xl border border-dashed border-white/15" />
          <GameIcon game={game} className="size-32" />
          <span className="text-lg font-semibold text-ink-2">{hint}</span>
        </span>
        <span
          aria-hidden={!open}
          className="flip-face flip-back absolute inset-0 flex flex-col items-center justify-center rounded-4xl border border-white/25 bg-[linear-gradient(170deg,var(--color-night-3),var(--color-night-2))] p-6 text-center shadow-[0_24px_60px_-24px_var(--accent)]"
        >
          {/* Le secret n'existe dans la page que lorsque la carte est retournée. */}
          {open && children}
        </span>
      </span>
    </button>
  )
}

/** Écran neutre entre deux joueurs : rien de secret n'est affiché. */
export function PassScreen({
  player,
  why,
  onReady,
}: {
  player: Player
  why: string
  onReady(): void
}) {
  // Un double appui du joueur précédent ne doit pas ouvrir l'écran du suivant.
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    play('turn')
    buzz('turn')
    const id = setTimeout(() => setArmed(true), 650)
    return () => clearTimeout(id)
  }, [])

  return (
    <Stage
      center
      footer={
        <>
          <p className="mb-0.5 text-center text-ink-3">Les autres regardent ailleurs.</p>
          <Button size="lg" disabled={!armed} sound="flip" onClick={onReady}>
            Appuie quand tu es prêt
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center">
        <p className="flex items-center gap-2 text-lg font-semibold text-ink-2">
          <Smartphone className="size-5.5" /> Passe le téléphone à
        </p>
        <div className="relative my-7 animate-pop flat:my-4">
          <span
            className="absolute inset-0 animate-ping rounded-full opacity-25"
            style={{ background: player.color }}
          />
          <Avatar player={player} size="xl" />
        </div>
        <h1 className="animate-rise text-[2.75rem] leading-tight font-extrabold break-words">
          {player.name}
        </h1>
        <p className="mt-3 text-lg text-ink-2">{why}</p>
      </div>
    </Stage>
  )
}

/** Rappel discret d'un secret, visible seulement tant que le doigt reste posé. */
export function Peek({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const show = () => {
    buzz('tap')
    setOpen(true)
  }
  const hide = () => setOpen(false)
  return (
    <>
      <button
        type="button"
        className="glass flex min-h-12 items-center gap-2 rounded-2xl px-4 text-base font-semibold text-ink-2 select-none"
        onPointerDown={show}
        onPointerUp={hide}
        onPointerLeave={hide}
        onPointerCancel={hide}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => (event.key === ' ' || event.key === 'Enter') && setOpen(true)}
        onKeyUp={hide}
        onBlur={hide}
      >
        {open ? <EyeOff className="size-4.75" /> : <Eye className="size-4.75" />}
        {label}
        <span className="text-sm font-medium text-ink-3">(reste appuyé)</span>
      </button>
      {open && (
        <Cover className="inset-x-0 top-[18%] z-50 flex justify-center px-6">
          <div className="animate-pop rounded-3xl border border-accent/60 bg-night-2 px-7 py-5 text-center shadow-[0_20px_60px_rgb(0_0_0/0.7)]">
            {children}
          </div>
        </Cover>
      )}
    </>
  )
}
