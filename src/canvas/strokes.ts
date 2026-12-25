/**
 * Dessins vectoriels compacts.
 *
 * Un point occupe quatre caractères : un trait d'une centaine de points pèse
 * donc moins d'un demi-kilo-octet sur le réseau, et deux traits se comparent
 * comme deux textes.
 */

export interface Stroke {
  /** Couleur CSS, ou « gomme ». */
  c: string
  /** Épaisseur, en millièmes du côté de la feuille. */
  w: number
  /** Points encodés. */
  d: string
}

export type Drawing = Stroke[]

export const ERASER = 'gomme'
export const PAPER = '#fffdf6'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const LOOKUP = new Map(Array.from(ALPHABET, (char, index) => [char, index]))
const MAX = 4095

function encodeValue(value: number): string {
  const n = Math.round(Math.min(1, Math.max(0, value)) * MAX)
  return ALPHABET[n >> 6]! + ALPHABET[n & 63]!
}

/** Points à plat [x0, y0, x1, y1…], coordonnées entre 0 et 1. */
export function encodePoints(points: readonly number[]): string {
  let out = ''
  for (const value of points) out += encodeValue(value)
  return out
}

export function decodePoints(data: string): number[] {
  const out: number[] = []
  for (let i = 0; i + 1 < data.length; i += 2) {
    const high = LOOKUP.get(data[i]!) ?? 0
    const low = LOOKUP.get(data[i + 1]!) ?? 0
    out.push(((high << 6) | low) / MAX)
  }
  if (out.length % 2 === 1) out.pop()
  return out
}

/** Ramer-Douglas-Peucker : retire les points qui n'apportent rien au tracé. */
export function simplify(points: readonly number[], epsilon = 0.0011): number[] {
  const count = points.length / 2
  if (count <= 2) return points.slice()
  const keep = new Uint8Array(count)
  keep[0] = 1
  keep[count - 1] = 1
  const stack: [number, number][] = [[0, count - 1]]

  while (stack.length > 0) {
    const [first, last] = stack.pop()!
    const ax = points[first * 2]!
    const ay = points[first * 2 + 1]!
    const dx = points[last * 2]! - ax
    const dy = points[last * 2 + 1]! - ay
    const length = Math.hypot(dx, dy)
    let worst = 0
    let index = -1
    for (let i = first + 1; i < last; i++) {
      const px = points[i * 2]! - ax
      const py = points[i * 2 + 1]! - ay
      const distance = length === 0 ? Math.hypot(px, py) : Math.abs(px * dy - py * dx) / length
      if (distance > worst) {
        worst = distance
        index = i
      }
    }
    if (index > 0 && worst > epsilon) {
      keep[index] = 1
      stack.push([first, index], [index, last])
    }
  }

  const out: number[] = []
  for (let i = 0; i < count; i++) if (keep[i]) out.push(points[i * 2]!, points[i * 2 + 1]!)
  return out
}

const MAX_STROKES = 600
const MAX_DATA = 24_000

/** Valide un trait reçu du réseau. */
export function isStroke(value: unknown): value is Stroke {
  if (typeof value !== 'object' || value === null) return false
  const { c, w, d } = value as Record<string, unknown>
  return (
    typeof c === 'string' &&
    (c === ERASER || /^#[0-9a-f]{6}$/i.test(c)) &&
    typeof w === 'number' &&
    w > 0 &&
    w <= 200 &&
    typeof d === 'string' &&
    d.length >= 4 &&
    d.length <= MAX_DATA
  )
}

export function sanitizeDrawing(value: unknown): Drawing {
  if (!Array.isArray(value)) return []
  return value
    .slice(0, MAX_STROKES)
    .filter(isStroke)
    .map(({ c, w, d }) => ({ c, w, d }))
}

/** Longueur du tracé, en côtés de feuille. */
export function lengthOf(points: readonly number[]): number {
  let total = 0
  for (let i = 2; i + 1 < points.length; i += 2) {
    total += Math.hypot(points[i]! - points[i - 2]!, points[i + 1]! - points[i - 1]!)
  }
  return total
}

/** Début du tracé, coupé à une fraction de sa longueur : sert à rejouer le geste. */
export function cutPoints(points: readonly number[], progress: number): number[] {
  if (progress >= 1 || points.length < 4) return points.slice()
  let left = lengthOf(points) * Math.max(0, progress)
  const out = points.slice(0, 2)
  for (let i = 2; i + 1 < points.length; i += 2) {
    const [ax, ay, bx, by] = [points[i - 2]!, points[i - 1]!, points[i]!, points[i + 1]!]
    const step = Math.hypot(bx - ax, by - ay)
    if (step >= left) {
      const share = step === 0 ? 0 : left / step
      out.push(ax + (bx - ax) * share, ay + (by - ay) * share)
      break
    }
    out.push(bx, by)
    left -= step
  }
  return out
}

type Ctx2D = CanvasRenderingContext2D

/**
 * Rayon des virages, en fraction de la feuille. Assez pour gommer les
 * tremblements du doigt, trop peu pour arrondir le coin d'une maison.
 */
const BEND = 0.02

/** Trace un trait lissé sur une feuille carrée de `size` pixels. */
export function paintPoints(
  ctx: Ctx2D,
  size: number,
  color: string,
  width: number,
  points: readonly number[],
): void {
  const count = points.length / 2
  if (count === 0) return

  const ink = color === ERASER ? PAPER : color
  const line = Math.max(1, (width / 1000) * size)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = line
  ctx.strokeStyle = ink
  ctx.fillStyle = ink

  const x = (i: number) => points[i * 2]! * size
  const y = (i: number) => points[i * 2 + 1]! * size

  ctx.beginPath()
  if (count === 1 || (count === 2 && x(0) === x(1) && y(0) === y(1))) {
    ctx.arc(x(0), y(0), line / 2, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  /** Point situé à `BEND` du sommet `i`, au plus à mi-chemin de son voisin `j`. */
  const near = (i: number, j: number): [number, number] => {
    const dx = x(j) - x(i)
    const dy = y(j) - y(i)
    const share = Math.min(0.5, (BEND * size) / Math.max(1e-6, Math.hypot(dx, dy)))
    return [x(i) + dx * share, y(i) + dy * share]
  }
  ctx.moveTo(x(0), y(0))
  for (let i = 1; i < count - 1; i++) {
    ctx.lineTo(...near(i, i - 1))
    ctx.quadraticCurveTo(x(i), y(i), ...near(i, i + 1))
  }
  ctx.lineTo(x(count - 1), y(count - 1))
  ctx.stroke()
}

export function paintStroke(ctx: Ctx2D, size: number, stroke: Stroke): void {
  paintPoints(ctx, size, stroke.c, stroke.w, decodePoints(stroke.d))
}

export function paintDrawing(ctx: Ctx2D, size: number, drawing: Drawing): void {
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, size, size)
  for (const stroke of drawing) paintStroke(ctx, size, stroke)
}
