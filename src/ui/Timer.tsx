import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'

/** Secondes restantes avant l'échéance, ou `null` s'il n'y en a pas. */
export function useSeconds(endsAt: number | null, now: () => number): number | null {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (endsAt === null) return () => {}
      const id = setInterval(notify, 120)
      return () => clearInterval(id)
    },
    [endsAt],
  )
  return useSyncExternalStore(subscribe, () =>
    endsAt === null ? null : Math.max(0, Math.ceil((endsAt - now()) / 1000)),
  )
}

/** Bips sur les dernières secondes, puis alarme si l'écran suivant ne sonne pas lui-même. */
function useTimerSound(seconds: number | null, alarm: boolean): void {
  const previous = useRef<number | null>(null)
  useEffect(() => {
    const before = previous.current
    previous.current = seconds
    if (seconds === null || before === null || seconds >= before) return
    if (seconds === 0) {
      if (!alarm) return
      play('alarm')
      buzz('alarm')
    } else if (seconds <= 5) {
      play('beep')
      buzz('tap')
    }
  }, [seconds, alarm])
}

export function clock(seconds: number): string {
  const rest = String(seconds % 60).padStart(2, '0')
  return seconds >= 60 ? `${Math.floor(seconds / 60)}:${rest}` : String(seconds)
}

interface Props {
  endsAt: number | null
  /** Durée totale, en secondes. */
  total: number
  now(): number
  shape?: 'bar' | 'ring'
  /** Sonne à zéro. */
  alarm?: boolean
  className?: string
}

const RADIUS = 44
const TURN = 2 * Math.PI * RADIUS

export function Timer({ endsAt, total, now, shape = 'bar', alarm = true, className }: Props) {
  const seconds = useSeconds(endsAt, now)
  useTimerSound(seconds, alarm)
  if (seconds === null || endsAt === null) return null

  const low = seconds <= Math.min(10, total / 3)
  const tone = low ? 'text-warn' : 'text-ink'
  // Nouvelle échéance, nouvelle jauge : elle repart du bon endroit.
  const gauge = <Gauge key={`${endsAt}:${total}`} {...{ endsAt, total, now, shape, low }} />

  if (shape === 'ring') {
    return (
      <div role="timer" className={cx('relative grid place-items-center', className)}>
        {gauge}
        <span className={cx('col-start-1 row-start-1 text-[1.7em] font-bold tabular-nums', tone)}>
          {clock(seconds)}
        </span>
      </div>
    )
  }
  return (
    <div role="timer" className={cx('flex items-center gap-3', className)}>
      {gauge}
      <span className={cx('min-w-11 text-right text-xl font-bold tabular-nums', tone)}>
        {clock(seconds)}
      </span>
    </div>
  )
}

interface GaugeProps {
  endsAt: number
  total: number
  now(): number
  shape: 'bar' | 'ring'
  low: boolean
}

/** Jauge animée en CSS : elle reste fluide sans redessiner React. */
function Gauge({ endsAt, total, now, shape, low }: GaugeProps) {
  const [elapsed] = useState(() => Math.max(0, total * 1000 - (endsAt - now())))
  const style = {
    '--turn': TURN,
    animationDuration: `${total}s`,
    animationDelay: `${-elapsed}ms`,
  } as CSSProperties

  if (shape === 'bar') {
    return (
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
        <div
          className={cx('timer-bar h-full origin-left rounded-full', low ? 'bg-warn' : 'bg-accent')}
          style={style}
        />
      </div>
    )
  }
  return (
    <svg viewBox="0 0 100 100" className="col-start-1 row-start-1 size-full -rotate-90">
      <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="rgb(255 255 255 / .1)" strokeWidth="7" />
      <circle
        cx="50"
        cy="50"
        r={RADIUS}
        fill="none"
        stroke={low ? 'var(--color-warn)' : 'var(--accent)'}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={TURN}
        className="timer-ring"
        style={style}
      />
    </svg>
  )
}
