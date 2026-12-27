import { Check, Minus, Plus } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'

function tap(): void {
  play('tap')
  buzz('tap')
}

interface FieldProps {
  label: string
  hint?: string
  children: ReactNode
  /** Commande placée à droite du libellé. */
  inline?: boolean
}

function Field({ label, hint, children, inline }: FieldProps) {
  return (
    <div className={cx('py-3', inline && 'flex items-center gap-4')}>
      <div className={cx(inline ? 'min-w-0 flex-1' : 'mb-2.5')}>
        <div className="font-semibold">{label}</div>
        {hint && <div className="text-[0.9375rem] leading-snug text-ink-2">{hint}</div>}
      </div>
      {children}
    </div>
  )
}

/** Regroupe des réglages dans une même carte. */
export function Fields({ children }: { children: ReactNode }) {
  return <div className="glass divide-y divide-white/8 rounded-3xl px-4 py-1">{children}</div>
}

interface StepperProps {
  label: string
  hint?: string
  value: number
  min: number
  max: number
  onChange(value: number): void
  format?(value: number): string
}

export function Stepper({ label, hint, value, min, max, onChange, format }: StepperProps) {
  const step = (delta: number) => {
    tap()
    onChange(Math.min(max, Math.max(min, value + delta)))
  }
  const button =
    'grid size-12 place-items-center rounded-2xl bg-white/10 transition-transform active:scale-90 disabled:opacity-25'
  return (
    <Field label={label} hint={hint} inline>
      <div role="group" aria-label={label} className="flex items-center">
        <button
          type="button"
          aria-label="Moins"
          className={button}
          disabled={value <= min}
          onClick={() => step(-1)}
        >
          <Minus className="size-5" />
        </button>
        <output className="min-w-12 px-1 text-center text-xl font-bold tabular-nums">
          {format ? format(value) : value}
        </output>
        <button
          type="button"
          aria-label="Plus"
          className={button}
          disabled={value >= max}
          onClick={() => step(1)}
        >
          <Plus className="size-5" />
        </button>
      </div>
    </Field>
  )
}

interface ToggleProps {
  label: string
  hint?: string
  checked: boolean
  onChange(checked: boolean): void
}

export function Toggle({ label, hint, checked, onChange }: ToggleProps) {
  const id = useId()
  return (
    <label htmlFor={id} className="flex min-h-14 cursor-pointer items-center gap-4 py-3">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-[0.9375rem] leading-snug text-ink-2">{hint}</span>}
      </span>
      <input
        id={id}
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(event) => {
          tap()
          onChange(event.target.checked)
        }}
      />
      <span
        aria-hidden
        className="relative h-8 w-14 shrink-0 rounded-full bg-white/15 transition-colors peer-checked:bg-accent peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent after:absolute after:top-1 after:left-1 after:size-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-6"
      />
    </label>
  )
}

export interface Option<T> {
  value: T
  label: string
  hint?: string
}

interface ChoiceProps<T> {
  label: string
  hint?: string
  options: readonly Option<T>[]
  value: T
  onChange(value: T): void
}

/** Un seul choix parmi quelques options courtes. */
export function Choice<T extends string | number>({
  label,
  hint,
  options,
  value,
  onChange,
}: ChoiceProps<T>) {
  const detail = options.find((option) => option.value === value)?.hint ?? hint
  return (
    <Field label={label} hint={detail}>
      <div role="radiogroup" aria-label={label} className="flex rounded-2xl bg-black/30 p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            className={cx(
              'min-h-12 min-w-0 flex-1 rounded-xl px-1.5 text-[0.9375rem] leading-tight font-semibold transition-colors',
              option.value === value ? 'bg-accent text-night' : 'text-ink-2',
            )}
            onClick={() => {
              tap()
              onChange(option.value)
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </Field>
  )
}

interface ChipsProps<T> {
  label: string
  hint?: string
  options: readonly Option<T>[]
  selected: readonly T[]
  onChange(selected: T[]): void
  /** Nombre maximal de choix. */
  max?: number
}

/** Plusieurs choix possibles. */
export function Chips<T extends string>({
  label,
  hint,
  options,
  selected,
  onChange,
  max = Infinity,
}: ChipsProps<T>) {
  return (
    <Field label={label} hint={hint}>
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const on = selected.includes(option.value)
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              disabled={!on && selected.length >= max}
              className={cx(
                'flex min-h-12 items-center gap-1.5 rounded-2xl border px-3.5 text-[0.9375rem] font-semibold',
                'transition-[transform,background-color] active:scale-95 disabled:opacity-35',
                on
                  ? 'border-accent bg-accent/22 text-ink'
                  : 'border-white/12 bg-white/5 text-ink-2',
              )}
              onClick={() => {
                tap()
                onChange(
                  on
                    ? selected.filter((value) => value !== option.value)
                    : [...selected, option.value],
                )
              }}
            >
              {on && <Check className="size-4.25 text-accent" />}
              {option.label}
            </button>
          )
        })}
      </div>
    </Field>
  )
}
