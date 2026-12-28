import type { Player } from '@/core/engine'
import { findPlayer } from '@/core/players'
import { GAMES } from '@/games/registry'
import { face, heading, linesOf, panel, podium, write, type TextStyle } from '@/lib/cardBlocks'
import {
  INK,
  makeCanvas,
  ratioOf,
  renderCard,
  toFile,
  type Block,
  type Shape,
} from '@/lib/exportCard'
import { captionOf, letter, STYLES } from './lettering'
import { fonts, measure } from './Meme'
import { PHOTOS } from './photos'
import type { MemeRecap } from './souvenir'
import { SIZE, templateOf } from './templates'

/** Grand côté du mème enregistré seul : net sur tous les écrans, léger à partager. */
const PIXELS = 1080

async function loadPhoto(template: string): Promise<HTMLImageElement> {
  const photo = new Image()
  photo.src = PHOTOS[template] ?? ''
  await Promise.all([photo.decode(), fonts])
  return photo
}

/** La photo et ses légendes, dans les unités du modèle. */
function paintMeme(
  context: CanvasRenderingContext2D,
  photo: HTMLImageElement,
  template: string,
  texts: readonly string[],
): void {
  const { w, h, zones } = templateOf(template)
  context.drawImage(photo, 0, 0, w, h)
  context.textAlign = 'center'
  context.lineJoin = 'round'

  zones.forEach((zone, i) => {
    const layout = letter(captionOf(texts, i), zone, measure)
    if (!layout) return
    const { font, weight, fill, outline } = STYLES[zone.look]
    const middle = zone.y + zone.h / 2
    context.save()
    context.translate(layout.x, middle)
    context.rotate(((zone.tilt ?? 0) * Math.PI) / 180)
    context.font = `${weight} ${layout.size}px ${font}, sans-serif`
    context.fillStyle = fill
    context.strokeStyle = '#000'
    context.lineWidth = outline * layout.size
    for (const { text, y } of layout.lines) {
      if (outline) context.strokeText(text, 0, y - middle)
      context.fillText(text, 0, y - middle)
    }
    context.restore()
  })
}

/** Le mème seul, prêt à être renvoyé dans une conversation. */
export async function memeToFile(template: string, texts: readonly string[]): Promise<File> {
  const { id, w, h } = templateOf(template)
  const photo = await loadPhoto(id)
  const scale = PIXELS / SIZE
  const [canvas, context] = makeCanvas(w * scale, h * scale)
  context.scale(scale, scale)
  paintMeme(context, photo, id, texts)
  return toFile(canvas, `meme-${id}.jpg`, 'image/jpeg')
}

function picture(photo: HTMLImageElement, { template, texts }: MemeRecap): Block {
  const { w, h } = templateOf(template)
  return {
    height: (_, width) => Math.min((width * h) / w, 420),
    most: (_, width) => (width * h) / w,
    paint({ ctx }, width, height) {
      const scale = height / h
      ctx.save()
      ctx.translate((width - w * scale) / 2, 0)
      ctx.scale(scale, scale)
      ctx.beginPath()
      ctx.roundRect(0, 0, w, h, 28 / scale)
      ctx.clip()
      paintMeme(ctx, photo, template, texts)
      ctx.restore()
    },
  }
}

/** Qui l'a signé, et ce que la table en a pensé. */
function signature(player: Player, votes: string, points: number): Block {
  const name: TextStyle = { size: 36, weight: 800, max: 1 }
  const less: TextStyle = { size: 26, weight: 500, color: INK.soft, max: 1 }
  const score: TextStyle = { size: 40, weight: 800, color: INK.good }
  return {
    height: () => 108,
    paint(pen, width) {
      panel(pen, 0, 0, width, 108)
      face(pen, player, 20, 16, 76)
      const gain = `+${points}`
      linesOf(pen, gain, width, score)
      const end = pen.ctx.measureText(gain).width
      const room = width - 116 - end - 60
      write(pen, linesOf(pen, player.name, room, name), 116, votes ? 12 : 32, name)
      write(pen, linesOf(pen, votes, room, less), 116, 60, less)
      write(pen, [gain], width - 30 - end, 28, score)
    },
  }
}

/** Un mème large tient dans un carré ; les autres, et le podium, demandent de la hauteur. */
export function shapeOf({ template, podium }: MemeRecap): Shape {
  const { w, h } = templateOf(template)
  return w / h >= 1.25 && podium.length === 0 ? 'carre' : 'vertical'
}

export const cardRatio = (recap: MemeRecap): number => ratioOf(shapeOf(recap))

/** Le mème encadré, signé, avec le podium quand c'est celui de la soirée. */
export async function memeCard(recap: MemeRecap, players: readonly Player[]): Promise<File> {
  const photo = await loadPhoto(recap.template)
  const author = findPlayer(players, recap.author)
  return renderCard({
    game: GAMES.meme,
    shape: shapeOf(recap),
    players: [author, ...recap.podium.map(({ id }) => findPlayer(players, id))],
    blocks: [
      heading(GAMES.meme.name, recap.title),
      picture(photo, recap),
      signature(author, recap.votes, recap.points),
      ...(recap.podium.length > 0
        ? [
            podium(
              recap.podium.map(({ id, rank, points }) => ({
                rank,
                player: findPlayer(players, id),
                value: `${points} pt${points > 1 ? 's' : ''}`,
              })),
            ),
          ]
        : []),
    ],
  })
}
