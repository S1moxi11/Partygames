import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Player, PlayerId } from '@/core/engine'
import type { LiveChannel } from '@/games/types'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from './Avatar'
import { Cover } from './Cover'

const EMOJIS = ['😂', '😱', '😍', '🤔', '👏', '🔥'] as const

interface Bubble {
  id: number
  emoji: string
  left: number
  from: Player | undefined
}

interface Reaction {
  k: 'reaction'
  emoji: number
}

interface Props {
  live: LiveChannel
  players: Player[]
  me: PlayerId | null
}

/** Émotions éphémères, signées d'un portrait et partagées sur tous les téléphones du salon. */
export function Reactions({ live, players, me }: Props) {
  const [bubbles, setBubbles] = useState<Bubble[]>([])
  const nextId = useRef(0)
  const lastSent = useRef(0)

  const show = (index: number, by: PlayerId | null) => {
    const emoji = EMOJIS[index]
    if (!emoji) return
    const from = players.find(({ id }) => id === by)
    const bubble = { id: nextId.current++, emoji, left: 6 + Math.random() * 72, from }
    setBubbles((list) => [...list.slice(-20), bubble])
  }
  const receive = useEffectEvent((data: unknown, from: PlayerId) => {
    const message = data as Partial<Reaction> | null
    if (message?.k === 'reaction' && typeof message.emoji === 'number') show(message.emoji, from)
  })
  useEffect(() => live.subscribe((data, from) => receive(data, from)), [live])

  return (
    <>
      <Cover aria-hidden className="inset-0 z-30 overflow-hidden">
        {bubbles.map((bubble) => (
          <span
            key={bubble.id}
            className="reaction absolute bottom-24 text-5xl leading-none"
            style={{ left: `${bubble.left}%` }}
            onAnimationEnd={() =>
              setBubbles((list) => list.filter((item) => item.id !== bubble.id))
            }
          >
            {bubble.emoji}
            {bubble.from && (
              <Avatar player={bubble.from} size="xs" className="absolute! -right-3 -bottom-2" />
            )}
          </span>
        ))}
      </Cover>
      <div role="group" aria-label="Réagir" className="grid grid-cols-6 flat:grid-cols-3">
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
              show(index, me)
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
