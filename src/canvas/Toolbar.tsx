import { Eraser, Trash2, Undo2 } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { IconButton } from '@/ui/Button'
import { ERASER } from './strokes'

/** Quatorze encres : de quoi tout dessiner sans hésiter. */
export const INKS = [
  { color: '#1b1726', name: 'Noir' },
  { color: '#7c8798', name: 'Gris' },
  { color: '#8a5a34', name: 'Marron' },
  { color: '#e5383b', name: 'Rouge' },
  { color: '#ff8a1f', name: 'Orange' },
  { color: '#ffd23f', name: 'Jaune' },
  { color: '#f4c096', name: 'Peau' },
  { color: '#35c96f', name: 'Vert' },
  { color: '#1d7a46', name: 'Sapin' },
  { color: '#4cc3ff', name: 'Ciel' },
  { color: '#2f5bea', name: 'Bleu' },
  { color: '#8f3ff0', name: 'Violet' },
  { color: '#ff5d9e', name: 'Rose' },
  { color: '#ffffff', name: 'Blanc' },
] as const

const WIDTHS = [
  { value: 9, name: 'Fin' },
  { value: 22, name: 'Moyen' },
  { value: 55, name: 'Épais' },
] as const

export interface Brush {
  color: string
  width: number
}

export const FIRST_BRUSH: Brush = { color: INKS[0].color, width: WIDTHS[0].value }

interface Props {
  brush: Brush
  onBrush(brush: Brush): void
  canUndo: boolean
  onUndo(): void
  onClear(): void
  /** Le bouton qui valide le dessin, sous les outils ou à leur suite selon la place. */
  children: ReactNode
}

function tap(): void {
  play('tap')
  buzz('tap')
}

export function Toolbar({ brush, onBrush, canUndo, onUndo, onClear, children }: Props) {
  const erasing = brush.color === ERASER
  return (
    <div className="flex flex-col gap-1.5 flat:gap-0">
      <div role="radiogroup" aria-label="Encre" className="grid grid-cols-7 slim:grid-cols-14">
        {INKS.map(({ color, name }) => (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={brush.color === color}
            aria-label={name}
            className="grid h-12 place-items-center"
            onClick={() => {
              tap()
              onBrush({ ...brush, color })
            }}
          >
            <span
              style={{ '--c': color } as CSSProperties}
              className={cx(
                'size-8.5 rounded-full border border-white/35 bg-[var(--c)] transition-transform',
                brush.color === color && 'scale-115 ring-3 ring-white ring-offset-2 ring-offset-night',
              )}
            />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div role="radiogroup" aria-label="Épaisseur" className="flex rounded-2xl bg-black/30">
          {WIDTHS.map(({ value, name }, index) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={brush.width === value}
              aria-label={name}
              className={cx(
                'grid size-12 place-items-center rounded-2xl',
                brush.width === value && 'bg-white/18',
              )}
              onClick={() => {
                tap()
                onBrush({ ...brush, width: value })
              }}
            >
              <span
                className="rounded-full bg-white"
                style={{ width: `${0.375 + index * 0.5}rem`, height: `${0.375 + index * 0.5}rem` }}
              />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <IconButton
            label="Gomme"
            aria-pressed={erasing}
            className={erasing ? 'bg-white text-night!' : ''}
            onClick={() =>
              onBrush({ ...brush, color: erasing ? INKS[0].color : ERASER })
            }
          >
            <Eraser />
          </IconButton>
          <IconButton label="Annuler le dernier trait" disabled={!canUndo} onClick={onUndo}>
            <Undo2 />
          </IconButton>
          <IconButton label="Tout effacer" disabled={!canUndo} onClick={onClear}>
            <Trash2 className="size-5.5" />
          </IconButton>
        </div>
        <div className="basis-full slim:grow slim:basis-0">{children}</div>
      </div>
    </div>
  )
}
