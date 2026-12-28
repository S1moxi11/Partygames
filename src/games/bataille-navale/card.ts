import type { Player, PlayerId } from '@/core/engine'
import { findPlayer } from '@/core/players'
import { GAMES } from '@/games/registry'
import { heading, note, ranking, winners } from '@/lib/cardBlocks'
import { fade, SANS, type Block, type Card, type Pen } from '@/lib/exportCard'
import { columnOf, rowOf } from './geometry'
import { CELL, crossPath, frame, hullPath, portholes, SEA_STOPS, victimRadius } from './shapes'
import type { SeaRecap } from './souvenir'

type Color = (id: PlayerId) => string

function water(pen: Pen, size: number): void {
  const { ctx, accent } = pen
  const { font, margin } = frame(size)
  const wide = size * CELL
  const light = ctx.createRadialGradient(wide / 2, wide * 0.38, 0, wide / 2, wide * 0.38, wide * 0.8)
  for (const [offset, color] of SEA_STOPS) light.addColorStop(offset, color)
  ctx.beginPath()
  ctx.roundRect(0, 0, wide, wide, 2.4)
  ctx.fillStyle = light
  ctx.fill()
  ctx.strokeStyle = fade(accent, 0.55)
  ctx.lineWidth = 0.5
  ctx.stroke()

  ctx.beginPath()
  for (let at = CELL; at < wide; at += CELL) {
    ctx.moveTo(at, 0)
    ctx.lineTo(at, wide)
    ctx.moveTo(0, at)
    ctx.lineTo(wide, at)
  }
  ctx.strokeStyle = fade('#8fd0ff', 0.17)
  ctx.lineWidth = 0.28
  ctx.stroke()

  ctx.fillStyle = '#a9c9e8'
  ctx.font = `600 ${font}px ${SANS}`
  ctx.textAlign = 'center'
  for (let i = 0; i < size; i++) {
    const middle = (i + 0.5) * CELL
    ctx.fillText(String.fromCharCode(65 + i), middle, font * 0.34 - margin / 2)
    ctx.fillText(String(i + 1), -margin / 2, middle + font * 0.34)
  }
}

function hull({ ctx }: Pen, { ship, player, wreck }: SeaRecap['hulls'][number], size: number, colorOf: Color) {
  const color = colorOf(player)
  ctx.save()
  ctx.translate(columnOf(ship.at, size) * CELL, rowOf(ship.at, size) * CELL)
  if (ship.down) {
    ctx.translate(CELL, 0)
    ctx.rotate(Math.PI / 2)
  }
  ctx.globalAlpha = wreck ? 0.75 : 1
  const shape = new Path2D(hullPath(ship.len))
  ctx.fillStyle = wreck ? fade('#0a1626', 0.85) : fade(color, 0.42)
  ctx.fill(shape)
  ctx.strokeStyle = color
  ctx.lineWidth = wreck ? 0.6 : 0.9
  ctx.lineJoin = 'round'
  ctx.setLineDash(wreck ? [1.8, 1.2] : [])
  ctx.stroke(shape)
  ctx.setLineDash([])
  ctx.lineWidth = 0.45
  for (const { x, r } of portholes(ship.len)) {
    ctx.beginPath()
    ctx.arc(x, 5, r, 0, Math.PI * 2)
    if (!wreck) {
      ctx.fillStyle = fade('#ffffff', 0.85)
      ctx.fill()
    }
    ctx.stroke()
  }
  ctx.restore()
}

function impact({ ctx }: Pen, { cell, victims }: SeaRecap['marks'][number], size: number, colorOf: Color) {
  const x = (columnOf(cell, size) + 0.5) * CELL
  const y = (rowOf(cell, size) + 0.5) * CELL
  const disc = (radius: number, color: string) => {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }
  if (victims.length === 0) {
    disc(1.35, fade('#bfe4ff', 0.62))
    return
  }
  ctx.strokeStyle = '#160a10'
  ctx.lineWidth = 0.5
  victims.forEach((id, i) => {
    disc(victimRadius(i, victims.length), colorOf(id))
    ctx.stroke()
  })
  ctx.lineWidth = 1.1
  ctx.lineCap = 'round'
  ctx.stroke(new Path2D(crossPath(x, y)))
}

/** La mer finale : flottes découvertes, épaves en pointillés, impacts. */
function sea({ size, hulls, marks }: SeaRecap, colorOf: Color): Block {
  return {
    height: () => 430,
    most: (_, width) => Math.min(width, 760),
    paint(pen, width, height) {
      const { ctx } = pen
      const { margin, side } = frame(size)
      const zoom = height / side
      ctx.save()
      ctx.translate((width - height) / 2, 0)
      ctx.scale(zoom, zoom)
      ctx.translate(margin, margin)
      water(pen, size)
      for (const item of hulls) hull(pen, item, size, colorOf)
      for (const mark of marks) impact(pen, mark, size, colorOf)
      ctx.restore()
    },
  }
}

const MODES: Record<SeaRecap['mode'], string> = {
  duel: 'Duel',
  tournoi: 'Tournoi',
  arene: 'Tous dans la même mer',
}

const count = (value: number, one: string, many: string) => `${value} ${value > 1 ? many : one}`

export function seaCard(recap: SeaRecap, players: readonly Player[]): Card {
  const person = (id: PlayerId) => findPlayer(players, id)
  const { mode, totals, standings, crew } = recap
  const shown = standings.map(({ id }) => person(id))
  const final = mode === 'tournoi' ? `La finale : ${crew.map((id) => person(id).name).join(' contre ')}` : ''
  const figures = [
    count(totals.shots, 'tir', 'tirs'),
    `${totals.hits} au but`,
    count(totals.sunk, 'bateau coulé', 'bateaux coulés'),
  ].join(', ')
  return {
    game: GAMES['bataille-navale'],
    shape: 'vertical',
    players: shown,
    blocks: [
      heading(GAMES['bataille-navale'].name, recap.headline, `${MODES[mode]}, ${standings.length} joueurs`),
      ...(standings.length <= 4 ? [winners(recap.winners.map(person))] : []),
      sea(recap, (id) => person(id).color),
      note(final ? `${final}. En tout, ${figures}.` : `${figures}.`),
      ranking(
        standings.map(({ id, rank, shots, hits, sunk, points }) => ({
          rank,
          player: person(id),
          detail: shots > 0 ? `${hits} sur ${shots}${sunk > 0 ? `, ${sunk} coulé${sunk > 1 ? 's' : ''}` : ''}` : 'Pas un tir',
          value: `${points} pt${points > 1 ? 's' : ''}`,
        })),
      ),
    ],
  }
}
