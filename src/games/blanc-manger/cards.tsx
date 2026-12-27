import type { ReactNode } from 'react'
import { capital, fillBlanks } from '@/core/french'
import { cx } from '@/lib/cx'

interface BlueProps {
  text: string
  /** Réponses à coller dans les trous. Sans elles, les trous restent visibles. */
  cards?: readonly string[]
  compact?: boolean
  className?: string
  children?: ReactNode
}

/** Carte bleue : la phrase, complétée au fur et à mesure. */
export function BlueCard({ text, cards = [], compact, className, children }: BlueProps) {
  const pieces = fillBlanks(text, cards)
  const length = pieces.reduce((sum, piece) => sum + Math.max(8, piece.text.length), 0)
  const large =
    length > 150
      ? 'text-xl short:text-[1.0625rem]'
      : length > 90
        ? 'text-[1.4375rem] short:text-lg'
        : 'text-[1.6875rem] short:text-[1.4375rem]'
  const small = length > 110 ? 'text-[1.0625rem]' : 'text-xl'
  return (
    <div
      className={cx(
        'rounded-[1.625rem] border border-white/25 bg-linear-to-br from-[#4a86ff] to-[#1f45d6] shadow-[0_14px_40px_rgb(24_54_190/0.4)]',
        compact ? 'px-4 py-3.5' : 'px-5 py-5.5 short:px-4 short:py-4',
        className,
      )}
    >
      <p
        className={cx(
          'leading-[1.38] font-extrabold text-pretty break-words text-white',
          compact ? small : large,
        )}
      >
        {pieces.map(({ text: piece, blank }, i) =>
          blank === null ? (
            piece
          ) : piece ? (
            <mark
              key={i}
              className="rounded-lg bg-paper box-decoration-clone px-1.5 py-0.5 text-night"
            >
              {piece}
            </mark>
          ) : (
            <span
              key={i}
              role="img"
              aria-label="trou"
              className="mr-0.5 ml-1 inline-block h-[0.85em] w-16 border-b-4 border-white/85"
            />
          ),
        )}
      </p>
      {children}
    </div>
  )
}

/** Césures possibles des mots trop longs pour une demi-largeur d'écran. */
const LONG = /(\p{L}{6,})(ments?|tions?|nistes?)(?!\p{L})/gu

/** Texte d'une carte blanche, tel qu'il s'imprime sur la carte. */
export const printed = (card: string): string => `${capital(card).replace(LONG, '$1\u00AD$2')}.`

export const WHITE =
  'flex min-h-24 w-full flex-col justify-between gap-2 rounded-[1.25rem] bg-paper p-3 text-left text-[1.0625rem] leading-[1.24] font-bold break-words text-night shadow-[0_6px_18px_rgb(0_0_0/0.35)]'

/** Dos des cartes blanches. */
export function Back() {
  return (
    <span
      aria-hidden
      className="grid size-full place-items-center rounded-[1.25rem] border-[5px] border-paper bg-linear-to-br from-[#4a86ff] to-[#1f45d6] font-neon text-4xl text-white/90"
    >
      ?
    </span>
  )
}

/** Contenu d'une réponse : une carte, ou deux empilées dans l'ordre des trous. */
export function Texts({ cards }: { cards: readonly string[] }) {
  return cards.map((card, i) => (
    <span key={card} className={cx('block', i > 0 && 'border-t-2 border-night/12 pt-2')}>
      {printed(card)}
    </span>
  ))
}
