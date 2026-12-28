import type { Player } from '@/core/engine'
import { fade, INK, mix, NEON, SANS, type Block, type Pen } from './exportCard'
import { wrap } from './wrap'

/** Pièces communes aux cartes souvenirs. */

export interface TextStyle {
  size: number
  weight?: 400 | 500 | 600 | 700 | 800
  color?: string
  font?: string
  /** Nombre maximal de lignes. */
  max?: number
  balanced?: boolean
  align?: 'left' | 'center'
}

const STEP = 1.24

const setFont = ({ ctx }: Pen, { size, weight = 600, font = SANS }: TextStyle) => {
  ctx.font = `${weight} ${size}px ${font}`
}

export function linesOf(pen: Pen, text: string, room: number, style: TextStyle): string[] {
  setFont(pen, style)
  return wrap(text, room, (value) => pen.ctx.measureText(value).width, style)
}

/** Premier style, du plus grand au plus petit, où le texte tient sans être coupé. */
function snug(pen: Pen, text: string, room: number, styles: readonly [TextStyle, ...TextStyle[]]): TextStyle {
  const fits = (style: TextStyle) =>
    linesOf(pen, text, room, { ...style, max: Infinity }).length <= (style.max ?? Infinity)
  return styles.find(fits) ?? styles.at(-1)!
}

export const heightOf = (lines: readonly string[], { size }: TextStyle): number =>
  lines.length * size * STEP

/** Écrit des lignes depuis (x, y), coin haut gauche ou milieu du haut. */
export function write(
  pen: Pen,
  lines: readonly string[],
  x: number,
  y: number,
  style: TextStyle,
): void {
  const { ctx } = pen
  setFont(pen, style)
  ctx.textAlign = style.align ?? 'left'
  ctx.fillStyle = style.color ?? INK.ink
  lines.forEach((line, i) => ctx.fillText(line, x, y + (i + 0.5) * style.size * STEP + style.size * 0.34))
}

/** Panneau arrondi, comme les cartes de l'application. */
export function panel(
  { ctx }: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  look: { fill?: string; stroke?: string; radius?: number } = {},
): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, look.radius ?? 28)
  ctx.fillStyle = look.fill ?? fade(INK.ink, 0.07)
  ctx.fill()
  if (look.stroke) {
    ctx.strokeStyle = look.stroke
    ctx.lineWidth = 2.5
    ctx.stroke()
  }
}

/** Portrait cerclé de la couleur du joueur, ou son avatar s'il n'y a pas de photo. */
export function face(pen: Pen, player: Player, x: number, y: number, size: number): void {
  const { ctx, faces } = pen
  const radius = size / 2
  const ring = Math.max(2.5, size * 0.05)
  const photo = faces.get(player.id)
  ctx.save()
  ctx.translate(x + radius, y + radius)
  ctx.beginPath()
  ctx.arc(0, 0, radius - ring / 2, 0, Math.PI * 2)
  ctx.fillStyle = mix(INK.panel, player.color, 0.3)
  ctx.fill()
  if (photo) {
    ctx.save()
    ctx.clip()
    ctx.drawImage(photo, -radius, -radius, size, size)
    ctx.restore()
  } else {
    ctx.font = `400 ${size * 0.54}px ${SANS}`
    ctx.textAlign = 'center'
    ctx.fillStyle = INK.ink
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = ctx.measureText(
      player.avatar,
    )
    ctx.fillText(player.avatar, 0, (up - down) / 2)
  }
  ctx.strokeStyle = player.color
  ctx.lineWidth = ring
  ctx.stroke()
  ctx.restore()
}

/** Portrait et prénom sur une ligne. Renvoie la largeur occupée. */
export function tag(
  pen: Pen,
  player: Player,
  x: number,
  y: number,
  size: number,
  room: number,
): number {
  const style: TextStyle = { size: size * 0.6, weight: 700, max: 1 }
  const gap = size * 0.24
  const lines = linesOf(pen, player.name, room - size - gap, style)
  face(pen, player, x, y, size)
  write(pen, lines, x + size + gap, y + (size - style.size * STEP) / 2, style)
  return size + gap + pen.ctx.measureText(lines[0] ?? '').width
}

/** Nom du jeu, puis titre en enseigne lumineuse. */
export function heading(name: string, title: string, sub = ''): Block {
  const top: TextStyle = { size: 30, weight: 700, color: INK.soft, align: 'center', max: 1 }
  const neon = (size: number, max: number): TextStyle => ({
    size,
    max,
    weight: 400,
    font: NEON,
    align: 'center',
    balanced: true,
  })
  const low: TextStyle = { size: 31, weight: 500, color: INK.soft, align: 'center', max: 2, balanced: true }
  const parts = (pen: Pen, width: number) => {
    const room = width - 40
    const big = snug(pen, title, room, [neon(66, 1), neon(56, 1), neon(66, 2), neon(54, 2), neon(46, 3)])
    return { big, title: linesOf(pen, title, room, big), sub: linesOf(pen, sub, width - 60, low) }
  }
  return {
    height(pen, width) {
      const { big, ...lines } = parts(pen, width)
      return heightOf([name], top) + 6 + heightOf(lines.title, big) + (sub ? 8 + heightOf(lines.sub, low) : 0)
    },
    paint(pen, width) {
      const { ctx, accent } = pen
      const { big, ...lines } = parts(pen, width)
      let y = 0
      write(pen, [name], width / 2, y, top)
      y += heightOf([name], top) + 6
      ctx.save()
      for (const [blur, opacity] of [[64, 0.55], [26, 0.85]] as const) {
        ctx.shadowBlur = blur
        ctx.shadowColor = fade(accent, opacity)
        write(pen, lines.title, width / 2, y, { ...big, color: mix('#ffffff', accent, 0.22) })
      }
      ctx.restore()
      y += heightOf(lines.title, big) + 8
      write(pen, lines.sub, width / 2, y, low)
    },
  }
}

/** Une phrase seule, au centre. */
export function note(text: string): Block {
  const style: TextStyle = { size: 28, weight: 500, color: INK.soft, align: 'center', max: 2, balanced: true }
  return {
    height: (pen, width) => heightOf(linesOf(pen, text, width, style), style),
    paint: (pen, width) => write(pen, linesOf(pen, text, width, style), width / 2, 0, style),
  }
}

/** Les vainqueurs, en grand. */
export function winners(players: readonly Player[]): Block {
  const shown = players.slice(0, 5)
  const size = shown.length > 3 ? 108 : 138
  const gap = 22
  return {
    height: () => size,
    paint(pen, width) {
      const start = (width - shown.length * (size + gap) + gap) / 2
      shown.forEach((player, i) => face(pen, player, start + i * (size + gap), 0, size))
    },
  }
}

/** Or, argent, bronze : les marches de Podium.tsx. */
const STEPS = ['#ffc83d', '#cfd6e6', '#e8975a']

export interface Row {
  rank: number
  player: Player
  /** Précision sous le prénom. */
  detail?: string
  value: string
}

/** Classement, sur une à trois colonnes selon le nombre de joueurs. */
export function ranking(rows: readonly Row[]): Block {
  const detailed = rows.some(({ detail }) => detail)
  const tall = detailed ? 84 : 68
  const gap = 12
  const score: TextStyle = { size: 28, weight: 800 }
  const names = [28, 25, 22].map((size): TextStyle => ({ size, weight: 700, max: 1 })) as [TextStyle]
  /** Ce qui reste au prénom entre le portrait et les points. */
  const roomOf = (pen: Pen, wide: number, value: string) => {
    setFont(pen, score)
    return wide - (tall + 40) - pen.ctx.measureText(value).width - 32
  }
  const grid = (pen: Pen, width: number) => {
    const wideOf = (columns: number) => (width - gap * (columns - 1)) / columns
    // Trois colonnes gagnent de la hauteur, mais jamais au prix d'un prénom coupé.
    const three = rows.every(({ player, value }) => {
      const room = roomOf(pen, wideOf(3), value)
      return linesOf(pen, player.name, room, { ...names.at(-1)!, max: Infinity }).length < 2
    })
    const columns = Math.min(rows.length, rows.length > 8 && three ? 3 : 2)
    return { wide: wideOf(columns), lines: Math.ceil(rows.length / columns) }
  }
  return {
    height: (pen, width) => grid(pen, width).lines * (tall + gap) - gap,
    paint(pen, width) {
      const { wide, lines } = grid(pen, width)
      rows.forEach(({ rank, player, detail, value }, i) => {
        // De haut en bas, puis colonne suivante : l'ordre se lit comme une liste.
        const x = Math.floor(i / lines) * (wide + gap)
        const y = (i % lines) * (tall + gap)
        const side = tall - 24
        panel(pen, x, y, wide, tall, {
          radius: 22,
          ...(rank === 1 && { fill: fade(pen.accent, 0.16), stroke: fade(pen.accent, 0.5) }),
        })
        write(pen, [String(rank)], x + 28, y + tall / 2 - 17, {
          size: 27,
          weight: 800,
          color: rank === 1 ? pen.accent : INK.faint,
          align: 'center',
        })
        face(pen, player, x + 50, y + 12, side)
        const left = x + 50 + side + 14
        const room = roomOf(pen, wide, value)
        const name = snug(pen, player.name, room, names)
        const less: TextStyle = { size: 22, weight: 500, color: INK.soft, max: 1 }
        write(pen, linesOf(pen, player.name, room, name), left, y + (detail ? 27 : tall / 2) - name.size * 0.6, name)
        if (detail) write(pen, linesOf(pen, detail, room, less), left, y + 45, less)
        write(pen, [value], left + room + 14, y + tall / 2 - 17, score)
      })
    },
  }
}

/** Les trois premiers côte à côte, le premier au milieu. */
export function podium(rows: readonly Row[]): Block {
  const [first, second, third] = rows
  const seats = [second, first, third].filter((row) => row !== undefined)
  const name: TextStyle = { size: 28, weight: 700, max: 1, align: 'center' }
  const less: TextStyle = { size: 24, weight: 600, color: INK.soft, max: 1, align: 'center' }
  const tall = 176
  return {
    height: () => tall,
    paint(pen, width) {
      const { ctx } = pen
      const wide = width / 3
      const start = (width - seats.length * wide) / 2
      seats.forEach(({ rank, player, value }, i) => {
        const middle = start + (i + 0.5) * wide
        const size = rank === 1 ? 104 : 84
        const top = 104 - size
        face(pen, player, middle - size / 2, top, size)
        ctx.beginPath()
        ctx.arc(middle + size * 0.36, 104 - 16, 19, 0, Math.PI * 2)
        ctx.fillStyle = STEPS[rank - 1] ?? INK.faint
        ctx.fill()
        write(pen, [String(rank)], middle + size * 0.36, 104 - 31, {
          size: 24,
          weight: 800,
          color: INK.night,
          align: 'center',
        })
        write(pen, linesOf(pen, player.name, wide - 24, name), middle, 108, name)
        write(pen, [value], middle, 143, less)
      })
    },
  }
}
