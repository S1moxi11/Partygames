import { ChevronDown, ChevronLeft, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { cx } from '@/lib/cx'
import { play, unlockAudio } from '@/lib/sound'
import { useKeyboard } from '@/lib/viewport'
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
    <header
      className={cx(
        'pt-safe relative z-20 flex shrink-0 items-center gap-1 flat:pt-1',
        'pr-[max(env(safe-area-inset-right),0.5rem)] pl-[max(env(safe-area-inset-left),0.5rem)]',
        // Sur un grand écran, elle reste en place quelle que soit la largeur de l'étape.
        'vast:left-1/2 vast:w-[min(100vw,64rem)] vast:-translate-x-1/2',
      )}
    >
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
      <ChevronLeft className="size-7" />
    </IconButton>
  )
}

interface StageProps {
  children: ReactNode
  /** Actions principales, toujours à portée de pouce. */
  footer?: ReactNode
  /** Centre le contenu dans la hauteur disponible. */
  center?: boolean
  /** Signale ce qui reste à voir plus bas. À couper quand la page le montre d'elle-même. */
  hint?: boolean
  className?: string
}

const FOOTER = 'px-safe pb-safe mx-auto flex w-full max-w-[32.5rem] shrink-0 flex-col gap-2.5 pt-2'

interface ScrollerProps {
  children: ReactNode
  /** Classes de la zone qui défile : ses fondus. */
  className: string
  /** Place de la flèche. Sans elle, rien ne signale la suite. */
  hint?: string | false
}

/**
 * Zone défilante. Tant que rien n'a bougé, une flèche y signale ce qui reste à
 * voir plus bas : une coupe tombée pile entre deux rangées laisserait croire que
 * l'écran s'arrête là.
 */
function Scroller({ children, className, hint }: ScrollerProps) {
  const zone = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  const typing = useKeyboard()
  useEffect(() => {
    const box = zone.current!
    const check = () =>
      setMore(box.scrollTop < 8 && box.scrollHeight - box.clientHeight > 2 * parseFloat(getComputedStyle(box).fontSize))
    const observer = new ResizeObserver(check)
    observer.observe(box)
    observer.observe(box.firstElementChild!)
    box.addEventListener('scroll', check, { passive: true })
    return () => {
      observer.disconnect()
      box.removeEventListener('scroll', check)
    }
  }, [])
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div
        ref={zone}
        className={cx(
          'scrollbar-none flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain',
          className,
        )}
      >
        {children}
      </div>
      {hint && (
        <div
          aria-hidden
          className={cx(
            'pointer-events-none absolute inset-x-0 flex justify-center transition-opacity duration-300',
            hint,
            (!more || typing) && 'opacity-0',
          )}
        >
          <ChevronDown
            strokeWidth={3}
            className="size-7 animate-nudge text-ink [filter:drop-shadow(0_0_0.25rem_var(--color-night))_drop-shadow(0_0_0.5rem_var(--color-night))]"
          />
        </div>
      )}
    </div>
  )
}

/**
 * Zone de contenu défilante, avec un pied fixe. Téléphone couché, le pied passe
 * à droite : le contenu garde toute la hauteur.
 */
export function Stage({ children, footer, center, hint = true, className }: StageProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col flat:flex-row">
      <Scroller
        className={footer ? 'fade-y' : 'fade-top'}
        hint={hint && (footer ? 'bottom-0 flat:bottom-safe' : 'bottom-safe')}
      >
        <main
          className={cx(
            'px-safe flex w-full flex-1 flex-col py-3 flat:pt-1',
            center && 'justify-center',
            footer ? 'flat:pr-3 flat:pb-safe' : 'pb-safe',
            className,
          )}
        >
          {children}
        </main>
      </Scroller>
      {footer && (
        <footer
          className={cx(
            FOOTER,
            'flat:mx-0 flat:w-[calc(17rem+env(safe-area-inset-right))] flat:justify-center flat:pl-1',
          )}
        >
          {footer}
        </footer>
      )}
    </div>
  )
}

interface BoardStageProps {
  /** Ce qui précède le plateau. */
  above: ReactNode
  /** Un dessin, une grille, une photo. */
  board: ReactNode
  /** Largeur du plateau divisée par sa hauteur. D'origine, un carré. */
  ratio?: number
  /** Ce qui le suit. */
  children?: ReactNode
  footer?: ReactNode
  /** Classe de hauteur minimale du plateau : en dessous, la page défile. */
  min?: string
  /** Classe de hauteur maximale. D'origine, toute la largeur de la colonne. */
  max?: string
}

/**
 * Étape bâtie autour d'un plateau, carré ou non. Debout, il prend la place que
 * lui laissent ses voisins, pour que tout tienne sans défiler. Écran couché, il
 * occupe la hauteur à gauche, et le reste s'empile à droite.
 */
export function BoardStage({
  above,
  board,
  ratio = 1,
  children,
  footer,
  min = 'min-h-56',
  max = 'max-h-[calc((min(100vw,32.5rem)-2.25rem)/var(--ratio))]',
}: BoardStageProps) {
  return (
    <div
      data-board
      style={{ '--ratio': ratio } as CSSProperties}
      className="flex min-h-0 flex-1 flex-col side:[container-type:size]"
    >
      <div
        className={cx(
          'flex min-h-0 flex-1 flex-col',
          // Largeur du plateau couché : la hauteur libre, bandeaux déduits, sans écraser la droite.
          'side:[--board:min((100cqh_-_0.25rem_-_max(var(--safe-bottom),1rem))_*_var(--ratio),56vw,100vw_-_21rem,36rem,36rem_*_var(--ratio))]',
          'side:pl-[calc(max(env(safe-area-inset-left),1.125rem)+var(--board))]',
          // Grand écran : à hauteur du plateau, ou un peu plus si la droite le demande.
          'vast:my-auto vast:max-h-full vast:min-h-[calc(var(--board)/var(--ratio)+0.25rem+max(var(--safe-bottom),1rem))] vast:flex-initial',
        )}
      >
        <Scroller
          className={cx(footer ? 'fade-y [--fade:0.75rem]' : 'fade-top', 'side:mask-none')}
          hint={footer ? 'bottom-0' : 'bottom-safe'}
        >
          <main
            className={cx(
              'px-safe flex w-full flex-1 flex-col py-3 side:pt-1 side:pl-4 vast:pl-6',
              !footer && 'pb-safe',
            )}
          >
            {above}
            <div
              className={cx(
                'grid flex-1 place-items-center [container-type:size]',
                min,
                max,
                // Ancré à la zone défilante, dont il sort par la gauche.
                'side:absolute side:top-1 side:right-full side:h-[calc(var(--board)/var(--ratio))] side:max-h-none side:min-h-0 side:w-(--board)',
              )}
            >
              <div className="w-[min(100cqw,100cqh*var(--ratio))]">{board}</div>
            </div>
            {children}
          </main>
        </Scroller>
        {footer && (
          <footer
            className={cx(
              FOOTER,
              'side:max-w-none side:pl-4 slim:flex-row slim:items-center slim:*:flex-1 vast:pl-6',
            )}
          >
            {footer}
          </footer>
        )}
      </div>
    </div>
  )
}

interface PageProps extends StageProps, TopBarProps {
  accent?: string
  back?: string | true
  /** S'étale sur les grands écrans, au lieu de rester en colonne. */
  wide?: boolean
}

export function Page({ accent, back, wide, left, title, actions, ...stage }: PageProps) {
  useAccent(accent)
  return (
    <div data-wide={wide || undefined} className="flex h-full animate-fade flex-col">
      <TopBar
        left={left ?? (back && <BackButton to={back === true ? undefined : back} />)}
        title={title}
        actions={actions}
      />
      <Stage {...stage} />
    </div>
  )
}

/** Deux volets côte à côte quand la page est assez large, l'un sous l'autre sinon. */
export function Panes({ children }: { children: ReactNode }) {
  return (
    <div className="@container">
      <div className="grid gap-x-8 @min-[46rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [&>*]:min-w-0">
        {children}
      </div>
    </div>
  )
}

/** Titre d'étape, en enseigne lumineuse. */
export function Title({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5 text-center low:mb-3.5">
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
