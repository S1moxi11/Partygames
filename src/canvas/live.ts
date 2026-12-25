import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { PlayerId } from '@/core/engine'
import type { LiveChannel } from '@/games/types'
import type { LiveStroke } from './DrawingPad'
import { encodePoints, isStroke, simplify, type Stroke } from './strokes'

/** Trait en cours, envoyé tel quel : le suivant remplace le précédent. */
interface LiveMessage {
  k: 'trait'
  /** Tour auquel le trait appartient. */
  turn: number
  /** Rang du trait dans le tour. Les suivants sont oubliés. */
  index: number
  stroke: Stroke | null
}

const EVERY = 70
const NONE: Stroke[] = []

/** Diffuse le geste en cours, au plus une quinzaine de fois par seconde. */
export function useLiveSender(live: LiveChannel, turn: number) {
  const last = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const post = (index: number, stroke: Stroke | null) => {
    clearTimeout(timer.current)
    last.current = Date.now()
    live.send({ k: 'trait', turn, index, stroke } satisfies LiveMessage)
  }

  return {
    /** Trait en train de se dessiner. */
    draw(index: number, { c, w, points }: LiveStroke) {
      clearTimeout(timer.current)
      const push = () => {
        const line = simplify(points)
        if (line.length >= 4) post(index, { c, w, d: encodePoints(line) })
      }
      const wait = EVERY - (Date.now() - last.current)
      if (wait <= 0) push()
      else timer.current = setTimeout(push, wait)
    },
    /** Trait terminé : la version définitive part tout de suite. */
    commit: (index: number, stroke: Stroke) => post(index, stroke),
    /** Retire les traits à partir de ce rang. */
    clear: (index: number) => post(index, null),
  }
}

/** Traits que quelqu'un d'autre est en train de poser pendant ce tour. */
export function useLiveStrokes(live: LiveChannel, turn: number, author: PlayerId | null): Stroke[] {
  const [state, setState] = useState<{ turn: number; strokes: Stroke[] }>({ turn, strokes: [] })
  const receive = useEffectEvent((data: unknown, from: PlayerId) => {
    const message = data as Partial<LiveMessage> | null
    if (message?.k !== 'trait' || message.turn !== turn || from !== author) return
    const { index, stroke } = message
    if (typeof index !== 'number' || index < 0 || index > 60) return
    if (stroke !== null && !isStroke(stroke)) return
    setState((before) => {
      const kept = (before.turn === turn ? before.strokes : []).slice(0, index)
      return { turn, strokes: stroke ? [...kept, stroke] : kept }
    })
  })
  useEffect(() => live.subscribe((data, from) => receive(data, from)), [live])
  return state.turn === turn ? state.strokes : NONE
}
