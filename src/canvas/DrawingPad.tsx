import { useEffect, useEffectEvent, useRef, type CSSProperties, type PointerEvent } from 'react'
import { cx } from '@/lib/cx'
import { surfaceOf, useResize } from './DrawingView'
import {
  encodePoints,
  paintDrawing,
  paintPoints,
  paintStroke,
  simplify,
  type Drawing,
  type Stroke,
} from './strokes'

/** Trait en train d'être dessiné. */
export interface LiveStroke {
  c: string
  w: number
  points: readonly number[]
}

/** Fige un geste : points superflus retirés, coordonnées compactées. */
export function bakeStroke({ c, w, points }: LiveStroke): Stroke | null {
  const line = simplify(points)
  if (line.length < 2) return null
  // Un simple point devient un trait minuscule : il faut deux positions.
  if (line.length === 2) line.push(line[0]!, line[1]!)
  return { c, w, d: encodePoints(line) }
}

interface Props {
  drawing: Drawing
  color: string
  width: number
  enabled: boolean
  onStroke(stroke: Stroke): void
  /** Trait en cours, à diffuser aux autres téléphones. */
  onLive?(stroke: LiveStroke): void
  className?: string
  style?: CSSProperties
}

/** Deux points plus proches que ça n'apportent rien. */
const MIN_STEP = 0.0025

/** Feuille carrée : les traits finis dessous, le trait en cours au-dessus. */
export function DrawingPad({
  drawing,
  color,
  width,
  enabled,
  onStroke,
  onLive,
  className,
  style,
}: Props) {
  const base = useRef<HTMLCanvasElement>(null)
  const top = useRef<HTMLCanvasElement>(null)
  const points = useRef<number[]>([])
  const pointer = useRef<number | null>(null)
  const frame = useRef(0)

  const paintSheet = () => {
    const surface = surfaceOf(base.current)
    if (surface) paintDrawing(surface.ctx, surface.size, drawing)
  }
  const paintLive = () => {
    const surface = surfaceOf(top.current)
    if (!surface) return
    const { ctx, size } = surface
    ctx.clearRect(0, 0, size, size)
    if (points.current.length > 0) paintPoints(ctx, size, color, width, points.current)
  }

  const onSheet = useEffectEvent(paintSheet)
  useEffect(() => onSheet(), [drawing])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  useResize(base, paintSheet)

  const add = (event: { clientX: number; clientY: number }, box: DOMRect) => {
    const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
    const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height))
    const list = points.current
    const count = list.length
    if (count > 0 && Math.hypot(x - list[count - 2]!, y - list[count - 1]!) < MIN_STEP) return
    list.push(x, y)
  }

  const start = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!enabled || pointer.current !== null || event.button > 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointer.current = event.pointerId
    points.current = []
    add(event, event.currentTarget.getBoundingClientRect())
    paintLive()
  }

  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    if (pointer.current !== event.pointerId) return
    const box = event.currentTarget.getBoundingClientRect()
    const events = event.nativeEvent.getCoalescedEvents?.() ?? []
    for (const item of events.length > 0 ? events : [event]) add(item, box)
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(paintLive)
    onLive?.({ c: color, w: width, points: points.current })
  }

  const end = (event: PointerEvent<HTMLCanvasElement>) => {
    if (pointer.current !== event.pointerId) return
    pointer.current = null
    cancelAnimationFrame(frame.current)
    const stroke = bakeStroke({ c: color, w: width, points: points.current })
    points.current = []
    if (!stroke) return
    // Posé tout de suite sur la feuille, sans attendre le prochain rendu.
    const surface = surfaceOf(base.current)
    if (surface) paintStroke(surface.ctx, surface.size, stroke)
    paintLive()
    onStroke(stroke)
  }

  return (
    <div
      style={style}
      className={cx('relative aspect-square w-full overflow-hidden rounded-3xl bg-paper', className)}
    >
      <canvas ref={base} className="absolute inset-0 size-full" />
      <canvas
        ref={top}
        role="img"
        aria-label={enabled ? 'Feuille de dessin' : 'Dessin en cours'}
        className={cx('absolute inset-0 size-full', enabled && 'cursor-crosshair touch-none')}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      />
    </div>
  )
}
