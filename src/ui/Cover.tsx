import { createContext, useContext, type ComponentProps } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '@/lib/cx'

/** Le cadre du jeu, une fois à l'écran. */
export const FrameContext = createContext<HTMLElement | null>(null)

/**
 * Couche posée sur tout le jeu, d'où qu'elle vienne : confettis, éclairs, bulles.
 * Elle remplace `position: fixed`, que Safari découpe au-dessus de sa barre.
 */
export function Cover({ className, ...props }: ComponentProps<'div'>) {
  const frame = useContext(FrameContext)
  return frame && createPortal(<div className={cx('pointer-events-none absolute', className)} {...props} />, frame)
}
