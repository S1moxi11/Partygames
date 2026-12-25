import { ChevronLeft, Volume2, VolumeX } from 'lucide-react'
import { useLayoutEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { cx } from '@/lib/cx'
import { play, unlockAudio } from '@/lib/sound'
import { useSettings } from '@/store/settings'
import { IconButton } from './Button'

export const HOME_ACCENT = '#ff5d9e'

/** Teinte de toute l'application tant que l'écran est affiché. */
export function useAccent(color: string = HOME_ACCENT): void {
  useLayoutEffect(() => {
    document.documentElement.style.setProperty('--accent', color)
  }, [color])
}

export function MuteButton() {
  const muted = useSettings((state) => state.muted)
  const toggle = useSettings((state) => state.toggleMuted)
  return (
    <IconButton
      label={muted ? 'Activer le son' : 'Couper le son'}
      aria-pressed={muted}
      onClick={() => {
        toggle()
        if (muted) {
          unlockAudio()
          play('good')
        }
      }}
    >
      {muted ? <VolumeX className="text-bad" /> : <Volume2 />}
    </IconButton>
  )
}

interface TopBarProps {
  /** Bouton de gauche : retour, quitter… */
  left?: ReactNode
  title?: ReactNode
  /** Boutons ajoutés avant celui du son. */
  actions?: ReactNode
}

/** Barre du haut, présente partout : le bouton « muet » y est toujours. */
export function TopBar({ left, title, actions }: TopBarProps) {
  return (
    <header className="pt-safe relative z-20 flex shrink-0 items-center gap-1 px-2">
      <div className="flex min-w-12 items-center">{left}</div>
      <div className="min-w-0 flex-1 truncate text-center text-lg font-bold">{title}</div>
      <div className="flex min-w-12 items-center justify-end">
        {actions}
        <MuteButton />
      </div>
    </header>
  )
}

export function BackButton({ to }: { to?: string }) {
  const navigate = useNavigate()
  return (
    <IconButton
      label="Retour"
      onClick={() => {
        // Arrivé par un lien direct, il n'y a pas d'écran précédent.
        const first = (window.history.state as { idx?: number } | null)?.idx === 0
        if (to) void navigate(to)
        else if (first) void navigate('/', { replace: true })
        else void navigate(-1)
      }}
    >
      <ChevronLeft size={28} />
    </IconButton>
  )
}

interface StageProps {
  children: ReactNode
  /** Actions principales, toujours à portée de pouce. */
  footer?: ReactNode
  /** Centre le contenu dans la hauteur disponible. */
  center?: boolean
  className?: string
}

/** Zone de contenu défilante, avec un pied fixe. */
export function Stage({ children, footer, center, className }: StageProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        className={cx(
          'scrollbar-none flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain',
          footer ? 'fade-bottom' : undefined,
        )}
      >
        <main
          className={cx(
            'px-safe flex w-full flex-1 flex-col py-3',
            center && 'justify-center',
            !footer && 'pb-safe',
            className,
          )}
        >
          {children}
        </main>
      </div>
      {footer && (
        <footer className="px-safe pb-safe flex shrink-0 flex-col gap-2.5 pt-2">{footer}</footer>
      )}
    </div>
  )
}

interface PageProps extends StageProps, TopBarProps {
  accent?: string
  back?: string | true
}

export function Page({ accent, back, left, title, actions, ...stage }: PageProps) {
  useAccent(accent)
  return (
    <div className="flex h-full animate-fade flex-col">
      <TopBar
        left={left ?? (back && <BackButton to={back === true ? undefined : back} />)}
        title={title}
        actions={actions}
      />
      <Stage {...stage} />
    </div>
  )
}

/** Titre d'étape, en enseigne lumineuse. */
export function Title({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5 text-center">
      <h1 className="neon text-[2rem] leading-[1.15] text-balance">{children}</h1>
      {sub && <p className="mx-auto mt-2 max-w-[34ch] text-balance text-ink-2">{sub}</p>}
    </div>
  )
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('glass rounded-3xl p-4', className)}>{children}</div>
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mt-6 mb-2.5 flex min-h-8 items-center justify-between gap-3 px-1">
      <h2 className="text-lg font-bold">{children}</h2>
      {aside && <div className="text-ink-2">{aside}</div>}
    </div>
  )
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex h-6.5 items-center gap-1 rounded-full bg-white/9 px-2.5',
        'text-[0.8125rem] font-semibold whitespace-nowrap text-ink-2',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Spinner({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-10 text-ink-2">
      <span className="size-10 animate-spin rounded-full border-3 border-white/15 border-t-accent" />
      {label}
    </div>
  )
}
