import { useEffect, useEffectEvent, useRef } from 'react'
import { cx } from '@/lib/cx'
import {
  cutPoints,
  decodePoints,
  lengthOf,
  PAPER,
  paintDrawing,
  paintPoints,
  type Drawing,
} from './strokes'

export interface Surface {
  ctx: CanvasRenderingContext2D
  size: number
}

/** Ajuste la définition du canvas à sa taille affichée. */
export function surfaceOf(canvas: HTMLCanvasElement | null): Surface | null {
  const width = canvas?.clientWidth ?? 0
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx || width === 0) return null
  const size = Math.round(width * Math.min(devicePixelRatio, 2.5))
  if (canvas.width !== size) {
    canvas.width = size
    canvas.height = size
  }
  return { ctx, size }
}

/** Prévient quand le canvas change de taille (rotation, clavier…). */
export function useResize(
  ref: { current: HTMLCanvasElement | null },
  onResize: () => void,
): void {
  const notify = useEffectEvent(onResize)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const observer = new ResizeObserver(() => notify())
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [ref])
}

interface Props {
  drawing: Drawing
  /** Rejoue le dessin trait par trait. */
  replay?: boolean
  className?: string
  label?: string
}

export function DrawingView({ drawing, replay = false, className, label = 'Dessin' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const playing = useRef(false)

  const paintAll = () => {
    const surface = surfaceOf(ref.current)
    if (surface) paintDrawing(surface.ctx, surface.size, drawing)
  }
  useResize(ref, () => {
    if (!playing.current) paintAll()
  })
  const settle = useEffectEvent(paintAll)

  useEffect(() => {
    const surface = replay ? surfaceOf(ref.current) : null
    // Les traits terminés sont gardés à part : seul le trait en cours est redessiné.
    const sheet = document.createElement('canvas')
    const done = sheet.getContext('2d')
    if (!surface || !done || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      settle()
      return
    }
    const { ctx, size } = surface
    const strokes = drawing.map(({ c, w, d }) => {
      const points = decodePoints(d)
      // Lever et reposer le doigt prend aussi du temps.
      return { c, w, points, weight: 0.18 + lengthOf(points) }
    })
    const total = strokes.reduce((sum, stroke) => sum + stroke.weight, 0)
    const duration = Math.min(5_500, 600 + total * 620)

    sheet.width = size
    sheet.height = size
    done.fillStyle = PAPER
    done.fillRect(0, 0, size, size)
    playing.current = true
    let index = 0
    let passed = 0
    let frame = 0
    const start = performance.now()

    const step = (time: number) => {
      const reached = ((time - start) / duration) * total
      let stroke = strokes[index]
      while (stroke && reached >= passed + stroke.weight) {
        paintPoints(done, size, stroke.c, stroke.w, stroke.points)
        passed += stroke.weight
        index += 1
        stroke = strokes[index]
      }
      if (!stroke) {
        playing.current = false
        settle()
        return
      }
      ctx.drawImage(sheet, 0, 0)
      if (reached > passed) {
        const progress = (reached - passed) / stroke.weight
        paintPoints(ctx, size, stroke.c, stroke.w, cutPoints(stroke.points, progress))
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => {
      playing.current = false
      cancelAnimationFrame(frame)
    }
  }, [drawing, replay])

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      className={cx('block aspect-square w-full rounded-3xl bg-paper', className)}
    />
  )
}
