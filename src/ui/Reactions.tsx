import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { LiveChannel } from '@/games/types'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'

const EMOJIS = ['😂', '😱', '😍', '🤔', '👏', '🔥'] as const

interface Bubble {
  id: number
  emoji: string
  left: number
}

interface Reaction {
  k: 'reaction'
  emoji: number
}

/** Émotions éphémères, partagées sur tous les téléphones du salon. */
export function Reactions({ live }: { live: LiveChannel }) {
  const [bubbles, setBubbles] = useState<Bubble[]>([])
  const nextId = useRef(0)
  const lastSent = useRef(0)

  const show = (index: number) => {
    const emoji = EMOJIS[index]
    if (!emoji) return
    const bubble = { id: nextId.current++, emoji, left: 8 + Math.random() * 78 }
    setBubbles((list) => [...list.slice(-20), bubble])
  }
  const receive = useEffectEvent((data: unknown) => {
    const message = data as Partial<Reaction> | null
    if (message?.k === 'reaction' && typeof message.emoji === 'number') show(message.emoji)
  })
  useEffect(() => live.subscribe((data) => receive(data)), [live])

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
        {bubbles.map((bubble) => (
          <span
            key={bubble.id}
            className="reaction absolute bottom-24 text-5xl"
            style={{ left: `${bubble.left}%` }}
            onAnimationEnd={() =>
              setBubbles((list) => list.filter((item) => item.id !== bubble.id))
            }
          >
            {bubble.emoji}
          </span>
        ))}
      </div>
      <div role="group" aria-label="Réagir" className="grid grid-cols-6">
        {EMOJIS.map((emoji, index) => (
          <button
            key={emoji}
            type="button"
            aria-label={`Réagir avec ${emoji}`}
            className="grid h-12 place-items-center text-3xl transition-transform active:scale-125"
            onClick={() => {
              if (Date.now() - lastSent.current < 120) return
              lastSent.current = Date.now()
              play('letter')
              buzz('tap')
              show(index)
              live.send({ k: 'reaction', emoji: index } satisfies Reaction)
            }}
          >
            {emoji}
          </button>
        ))}
      </div>
    </>
  )
}
