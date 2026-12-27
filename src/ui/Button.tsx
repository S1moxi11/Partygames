import type { ComponentProps, MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play, type SoundName } from '@/lib/sound'

const FILLED = 'btn-fill font-bold'

const TONES = {
  accent: `${FILLED} [--fill:var(--accent)]`,
  good: `${FILLED} [--fill:var(--color-good)]`,
  warn: `${FILLED} [--fill:var(--color-warn)]`,
  bad: `${FILLED} [--fill:var(--color-bad)]`,
  glass: 'glass font-semibold text-ink',
  ghost: 'font-semibold text-ink-2',
} as const

const SIZES = {
  sm: 'min-h-12 rounded-2xl px-4 text-base',
  md: 'min-h-14 rounded-[1.25rem] px-5 text-lg',
  lg: 'min-h-17 rounded-3xl px-6 text-xl low:min-h-15 flat:min-h-13',
} as const

interface Look {
  tone?: keyof typeof TONES
  size?: keyof typeof SIZES
  /** Occupe toute la largeur. */
  block?: boolean
  icon?: ReactNode
  sound?: SoundName | null
}

function look({ tone = 'accent', size = 'md', block = true }: Look, className?: string): string {
  return cx(
    'inline-flex items-center justify-center gap-2.5 py-1.5 text-center leading-tight [&>svg]:shrink-0',
    'transition-[transform,opacity] duration-100 active:scale-[0.97] disabled:active:scale-100',
    (tone === 'glass' || tone === 'ghost') && 'disabled:opacity-40',
    TONES[tone],
    SIZES[size],
    block && 'w-full',
    className,
  )
}

function feedback(sound: SoundName | null = 'tap'): void {
  if (sound) play(sound)
  buzz('tap')
}

export function Button({
  tone,
  size,
  block,
  icon,
  sound,
  className,
  onClick,
  children,
  ...rest
}: Look & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={look({ tone, size, block }, className)}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        feedback(sound)
        onClick?.(event)
      }}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}

export function ButtonLink({
  tone,
  size,
  block,
  icon,
  sound,
  className,
  children,
  ...rest
}: Look & ComponentProps<typeof Link>) {
  return (
    <Link className={look({ tone, size, block }, className)} onClick={() => feedback(sound)} {...rest}>
      {icon}
      {children}
    </Link>
  )
}

interface IconButtonProps extends ComponentProps<'button'> {
  /** Lu par les lecteurs d'écran : l'icône seule ne suffit pas. */
  label: string
}

export function IconButton({ label, className, onClick, children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cx(
        'grid size-12 shrink-0 place-items-center rounded-2xl text-ink-2',
        'transition-transform duration-100 active:scale-90 disabled:opacity-30',
        className,
      )}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        feedback()
        onClick?.(event)
      }}
      {...rest}
    >
      {children}
    </button>
  )
}
