import { AnimatePresence, motion } from 'framer-motion'
import { useToasts } from '@/store/toast'

export function Toaster() {
  const items = useToasts((state) => state.items)
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[calc(max(env(safe-area-inset-top),10px)+56px)] z-50 flex flex-col items-center gap-2 px-5"
    >
      <AnimatePresence>
        {items.map((item) => (
          <motion.div
            key={item.id}
            layout
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="rounded-2xl border border-white/15 bg-night-3 px-4 py-3 text-center text-base font-semibold shadow-[0_12px_40px_rgb(0_0_0/0.55)]"
          >
            {item.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
