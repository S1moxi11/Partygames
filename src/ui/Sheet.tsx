import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { X } from 'lucide-react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { IconButton } from './Button'

interface Props {
  open: boolean
  onClose(): void
  title: string
  children: ReactNode
  footer?: ReactNode
}

/** Panneau qui monte du bas de l'écran. */
export function Sheet({ open, ...panel }: Props) {
  return <AnimatePresence>{open && <Panel {...panel} />}</AnimatePresence>
}

const SPRING = { type: 'spring', stiffness: 380, damping: 36 } as const

function Panel({ onClose, title, children, footer }: Omit<Props, 'open'>) {
  const dialog = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const drag = useDragControls()

  // <dialog> natif : focus retenu, touche Échap et arrière-plan inerte offerts.
  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    panel.current?.focus({ preventScroll: true })
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="fixed top-[var(--app-y,0px)] left-0 m-0 h-[var(--app-h,100dvh)] max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-black/65"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        ref={panel}
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[90%] max-w-[520px] flex-col rounded-t-[32px] border-t border-white/15 bg-night-2 shadow-[0_-20px_60px_rgb(0_0_0/0.6)] outline-none"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={SPRING}
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, { offset, velocity }) => {
          if (offset.y > 90 || velocity.y > 600) onClose()
        }}
      >
        <div
          className="flex shrink-0 touch-none items-center gap-2 pt-3 pr-3 pb-1 pl-5"
          onPointerDown={(event) => drag.start(event)}
        >
          <span className="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/25" />
          <h2 className="flex-1 pt-1 text-xl font-bold">{title}</h2>
          <IconButton label="Fermer" onClick={onClose}>
            <X />
          </IconButton>
        </div>
        <div
          className={cx(
            'scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-4',
            footer ? 'fade-bottom' : undefined,
          )}
        >
          {children}
        </div>
        <div className="pb-safe flex shrink-0 flex-col gap-2.5 px-5">{footer}</div>
      </motion.div>
    </dialog>
  )
}
