import { PAPER, paintStroke, type Drawing } from '@/canvas/strokes'
import type { Player, PlayerId } from '@/core/engine'
import { ofName } from '@/core/french'
import { findPlayer } from '@/core/players'
import { GAMES } from '@/games/registry'
import { heading, heightOf, linesOf, panel, tag, write, type TextStyle } from '@/lib/cardBlocks'
import { fade, INK, type Block, type Card, type Pen, type Shape } from '@/lib/exportCard'
import type { Chain, TopDrawing } from './souvenir'

const GAME = GAMES['telephone-dessine']
const CHANCE: Player = { id: '', name: 'Le hasard', avatar: '🎲', color: '#7c8798' }

type Who = (id: PlayerId | null) => Player

/** La phrase de départ, dans la même bulle que pendant l'album. */
function bubble(text: string, by: Player): Block {
  const style: TextStyle = { size: 40, weight: 800, max: 4 }
  const lines = (pen: Pen, width: number) => linesOf(pen, text || '(silence gêné)', width - 64, style)
  return {
    height: (pen, width) => 62 + heightOf(lines(pen, width), style) + 44,
    paint(pen, width) {
      const rows = lines(pen, width)
      tag(pen, by, 0, 0, 46, width)
      panel(pen, 0, 62, width, heightOf(rows, style) + 44, {
        fill: fade(pen.accent, 0.12),
        stroke: fade(pen.accent, 0.45),
        radius: 30,
      })
      write(pen, rows, 32, 84, style)
    },
  }
}

interface Cell {
  art: Drawing
  by: Player
  caption: string
  /** Fin de l'histoire, mise en couleur. */
  last?: boolean
  /** Auteur de la légende, quand ce n'est pas une consigne. */
  author?: Player
}

function sheet({ ctx }: Pen, art: Drawing, x: number, y: number, size: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.beginPath()
  ctx.roundRect(0, 0, size, size, 26)
  ctx.clip()
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, size, size)
  for (const stroke of art) paintStroke(ctx, size, stroke)
  ctx.restore()
}

const GAP = 26
const HEAD = 54
const FOOT = 40

/** Des dessins signés, chacun avec sa phrase dessous. Ils prennent toute la place libre. */
function drawings(cells: readonly Cell[]): Block {
  const columns = cells.length > 4 ? 3 : cells.length === 4 ? 2 : cells.length
  const rows = Math.ceil(cells.length / columns)
  const style: TextStyle = { size: columns === 3 ? 25 : 28, weight: 700, max: 5 }
  const wideOf = (width: number) => (width - GAP * (columns - 1)) / columns
  /** Hauteur du texte le plus long de chaque rangée. */
  const texts = (pen: Pen, width: number) =>
    Array.from({ length: rows }, (_, row) =>
      Math.max(
        0,
        ...cells.slice(row * columns, (row + 1) * columns).map(({ caption, author }) => {
          const lines = linesOf(pen, caption, wideOf(width), style)
          return heightOf(lines, style) + (author ? FOOT : 0) + (lines.length > 0 ? 12 : 0)
        }),
      ),
    )
  const fixed = (pen: Pen, width: number) =>
    texts(pen, width).reduce((sum, height) => sum + height + HEAD, 0) + GAP * (rows - 1)
  return {
    height: (pen, width) => fixed(pen, width) + rows * Math.min(wideOf(width), 270),
    most: (pen, width) => fixed(pen, width) + rows * Math.min(wideOf(width), 620),
    paint(pen, width, height) {
      const wide = wideOf(width)
      const size = Math.min(wide, (height - fixed(pen, width)) / rows)
      const under = texts(pen, width)
      let y = 0
      for (let row = 0; row < rows; row++) {
        const line = cells.slice(row * columns, (row + 1) * columns)
        // Une dernière rangée incomplète se recentre.
        const start = ((columns - line.length) * (wide + GAP)) / 2
        line.forEach((cell, column) => {
          const x = start + column * (wide + GAP)
          // Un dessin plus étroit que sa colonne reste au milieu, son texte avec lui.
          const left = x + (wide - size) / 2
          tag(pen, cell.by, left, y, 40, size)
          sheet(pen, cell.art, left, y + HEAD, size)
          const lines = linesOf(pen, cell.caption, wide, style)
          const top = y + HEAD + size + 12
          write(pen, lines, x + wide / 2, top, {
            ...style,
            align: 'center',
            color: cell.last ? pen.accent : INK.ink,
          })
          if (cell.author) signature(pen, cell.author, x + wide / 2, top + heightOf(lines, style) + 6, wide)
        })
        y += HEAD + size + under[row]! + GAP
      }
    },
  }
}

/** « Zoé », en petit et centré, sous une description. */
function signature(pen: Pen, by: Player, middle: number, y: number, room: number): void {
  const style: TextStyle = { size: 21, weight: 500, color: INK.faint, align: 'center', max: 1 }
  write(pen, linesOf(pen, by.name, room, style), middle, y, style)
}

const personOf =
  (players: readonly Player[]): Who =>
  (id) =>
    id ? findPlayer(players, id) : CHANCE

/** Peu de dessins et de texte : un carré. Au-delà, il faut de la hauteur. */
const shapeOf = (texts: readonly string[]): Shape => {
  const wordy = texts.some((text) => text.length > 48)
  return texts.length > 3 || (texts.length < 3 && wordy) ? 'vertical' : 'carre'
}

export function chainCard(chain: Chain, players: readonly Player[]): Card {
  const who = personOf(players)
  const { owner, opening, steps } = chain
  const title = owner ? `La chaîne ${ofName(who(owner).name)}` : 'La chaîne complète'
  const cells = steps.map(({ art, by, said }, i): Cell => ({
    art,
    by: who(by),
    caption: said ? said.text || '(silence gêné)' : '',
    ...(said && { author: who(said.by) }),
    last: i === steps.length - 1,
  }))
  return {
    game: GAME,
    shape: shapeOf(cells.map(({ caption }) => caption)),
    players: [opening?.by, ...steps.map(({ by }) => by)].flatMap((id) => (id ? [who(id)] : [])),
    blocks: [
      heading(GAME.name, title),
      ...(opening ? [bubble(opening.text, who(opening.by))] : []),
      ...(cells.length > 0 ? [drawings(cells)] : []),
    ],
  }
}

export function topCard(list: readonly TopDrawing[], players: readonly Player[]): Card {
  const who = personOf(players)
  return {
    game: GAME,
    shape: shapeOf(list.map(({ prompt }) => prompt)),
    players: list.map(({ by }) => who(by)),
    blocks: [
      heading(GAME.name, 'Nos plus beaux dessins', 'Et ce qu’il fallait dessiner'),
      drawings(list.map(({ art, by, prompt }) => ({ art, by: who(by), caption: prompt || 'Sujet libre' }))),
    ],
  }
}
