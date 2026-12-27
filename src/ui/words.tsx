import { useState, type ReactNode, type Ref } from 'react'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import type { GameId } from '@/games/types'
import { Button } from './Button'
import { Stage } from './layout'
import { FlipCard } from './secret'

/** Mot en grand, qui rétrécit juste ce qu'il faut pour tenir. */
export function BigWord({ children, className }: { children: string; className?: string }) {
  const longest = Math.max(...children.split(/\s+/).map((word) => word.length))
  const size =
    longest > 13 || children.length > 26
      ? 'text-2xl'
      : longest > 9 || children.length > 16
        ? 'text-3xl'
        : 'text-[2.6rem]'
  return (
    <span className={cx('block leading-[1.12] font-extrabold break-words', size, className)}>
      {children}
    </span>
  )
}

interface SecretCardProps {
  game: GameId
  hint?: string
  children: ReactNode
  /** Le joueur a vu son secret et passe la main. */
  onSeen(): void
  confirm?: string
}

/** Distribution secrète : retourner la carte, mémoriser, confirmer. */
export function SecretCard({
  game,
  hint,
  children,
  onSeen,
  confirm = 'C’est mémorisé',
}: SecretCardProps) {
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(false)
  return (
    <Stage
      center
      footer={
        <Button size="lg" disabled={!seen} onClick={onSeen}>
          {confirm}
        </Button>
      }
    >
      <FlipCard
        game={game}
        hint={hint}
        open={open}
        onFlip={(next) => {
          setOpen(next)
          setSeen(true)
        }}
      >
        {children}
      </FlipCard>
    </Stage>
  )
}

interface WriteBoxProps {
  value: string
  onChange(value: string): void
  maxLength: number
  placeholder: string
  label: string
  /** Lignes visibles. */
  rows?: number
  /** Saisie en plusieurs étapes : la touche Entrée mène à la suivante. */
  onNext?: (() => void) | undefined
  ref?: Ref<HTMLTextAreaElement>
}

/** Grand champ pour une phrase : la touche Entrée range le clavier. */
export function WriteBox({
  value,
  onChange,
  maxLength,
  placeholder,
  label,
  rows = 3,
  onNext,
  ref,
}: WriteBoxProps) {
  return (
    <textarea
      ref={ref}
      value={value}
      maxLength={maxLength}
      rows={rows}
      placeholder={placeholder}
      aria-label={label}
      autoCapitalize="sentences"
      enterKeyHint={onNext ? 'next' : 'done'}
      className="w-full resize-none rounded-3xl border border-white/20 bg-black/35 px-5 py-4 text-[1.35rem] leading-snug font-bold placeholder:font-medium placeholder:text-ink-3 focus:border-accent focus:outline-none low:max-h-[5.875rem]"
      onChange={(event) => onChange(event.target.value.replace(/\n/g, ' '))}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        if (onNext) onNext()
        else event.currentTarget.blur()
      }}
    />
  )
}

interface GuessFormProps {
  placeholder: string
  maxLength: number
  submit: string
  onSubmit(text: string): void
}

/** Champ de réponse unique, validé au clavier ou au bouton. */
export function GuessForm({ placeholder, maxLength, submit, onSubmit }: GuessFormProps) {
  const [text, setText] = useState('')
  const ready = text.trim().length > 0
  return (
    <form
      // Clavier ouvert, le bouton reste visible sous le champ.
      data-reveal
      className="flex w-full scroll-my-4 flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!ready) return
        play('tap')
        buzz('tap')
        onSubmit(text)
      }}
    >
      <input
        type="text"
        value={text}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="send"
        className="h-16 w-full rounded-2xl border border-white/20 bg-black/35 px-4 text-center text-2xl font-bold placeholder:text-lg placeholder:font-medium placeholder:text-ink-3 focus:border-accent focus:outline-none"
        onChange={(event) => setText(event.target.value)}
      />
      <button
        type="submit"
        disabled={!ready}
        className="btn-fill min-h-14 rounded-[1.25rem] text-lg font-bold transition-transform [--fill:var(--accent)] active:scale-[0.97]"
      >
        {submit}
      </button>
    </form>
  )
}
