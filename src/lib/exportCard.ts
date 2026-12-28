import type { Player, PlayerId } from '@/core/engine'
import { photoOf } from '@/store/photos'

/**
 * Cartes souvenirs : des images nettes, dessinées sur le téléphone qui les
 * demande, à partir de ce qu'il affiche déjà. Rien ne passe par le réseau, et
 * rien sur la carte ne dit où la partie s'est jouée : ni code de salon, ni lien.
 *
 * Une carte est une pile de blocs. Chacun annonce la hauteur qu'il lui faut, puis
 * se peint : la mise en page réduit l'ensemble plutôt que de laisser déborder.
 */

export const SHAPES = {
  carre: { w: 1080, h: 1080 },
  vertical: { w: 1080, h: 1350 },
} as const

export type Shape = keyof typeof SHAPES

export const ratioOf = (shape: Shape): number => SHAPES[shape].w / SHAPES[shape].h

/** Couleurs de index.css, que le canvas ne sait pas lire. */
export const INK = {
  night: '#0b0a14',
  panel: '#151226',
  ink: '#f7f4ff',
  soft: '#c0bad6',
  faint: '#928bad',
  good: '#3ee6a0',
  warn: '#ffb020',
} as const

export const SANS = 'Bricolage, ui-rounded, system-ui, sans-serif'
export const NEON = '"Tilt Neon", Bricolage, system-ui, sans-serif'

export interface Pen {
  ctx: CanvasRenderingContext2D
  accent: string
  /** Portraits prêts à peindre. Qui n'y figure pas garde son avatar. */
  faces: ReadonlyMap<PlayerId, CanvasImageSource>
}

export interface Block {
  /** Hauteur nécessaire pour cette largeur. */
  height(pen: Pen, width: number): number
  /** Hauteur utile, pour un bloc qui sait grandir. */
  most?(pen: Pen, width: number): number
  /** Peint à partir de l'origine. */
  paint(pen: Pen, width: number, height: number): void
}

export interface Card {
  game: { id: string; name: string; accent: string }
  shape: Shape
  blocks: Block[]
  /** Personnes dont le portrait figure sur la carte. */
  players: readonly Player[]
}

const MARGIN = 48
const GAP = 26
/** Bandeau du bas, avec le nom de l'application. */
const BAND = 78

interface Size {
  min: number
  max: number
}

export interface Arrangement {
  /** Échelle de toute la pile, 1 quand elle tient telle quelle. */
  scale: number
  /** Position et hauteur de chaque bloc, avant mise à l'échelle. */
  rows: { y: number; h: number }[]
}

/**
 * Range les blocs dans la hauteur donnée. Trop hauts, ils rétrécissent tous
 * ensemble ; sinon, les blocs souples se partagent la place qui reste.
 */
export function arrange(
  sizes: (width: number) => Size[],
  width: number,
  height: number,
  gap = GAP,
): Arrangement {
  const total = (list: readonly Size[]) =>
    list.reduce((sum, { min }) => sum + min, 0) + gap * Math.max(0, list.length - 1)
  let scale = 1
  while (scale > 0.3 && total(sizes(width / scale)) > height / scale) scale -= 0.02

  const list = sizes(width / scale)
  const heights = list.map(({ min }) => min)
  let rest = Math.max(0, height / scale - total(list))
  for (;;) {
    const open = list.flatMap(({ max }, i) => (max - heights[i]! > 0.5 ? [i] : []))
    if (open.length === 0 || rest < 0.5) break
    const share = rest / open.length
    for (const i of open) {
      const more = Math.min(share, list[i]!.max - heights[i]!)
      heights[i]! += more
      rest -= more
    }
  }

  // Ce qui reste encore aère la pile, puis la centre.
  const air = Math.min(30, rest / Math.max(1, list.length + 1))
  let y = (rest - air * Math.max(0, list.length - 1)) / 2
  const rows = heights.map((h) => {
    const row = { y, h }
    y += h + gap + air
    return row
  })
  return { scale, rows }
}

/** Mélange deux couleurs `#rrggbb`. */
export function mix(from: string, to: string, share: number): string {
  const channel = (color: string, i: number) => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16)
  return `#${[0, 1, 2]
    .map((i) => Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * share))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`
}

/** `#rrggbb` avec une opacité de 0 à 1. */
export function fade(color: string, opacity: number): string {
  return color + Math.round(opacity * 255).toString(16).padStart(2, '0')
}

/** Lueur ovale, comme derrière l'application. */
function glow(pen: Pen, x: number, y: number, rx: number, ry: number, from: string, end: number) {
  const { ctx } = pen
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(rx, ry)
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  light.addColorStop(0, from)
  light.addColorStop(end, from.slice(0, 7) + '00')
  ctx.fillStyle = light
  ctx.beginPath()
  ctx.arc(0, 0, 1, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function backdrop(pen: Pen, w: number, h: number): void {
  const { ctx, accent } = pen
  ctx.fillStyle = INK.night
  ctx.fillRect(0, 0, w, h)
  glow(pen, w * 0.5, h * -0.12, w * 1.3, h * 0.58, fade(accent, 0.34), 0.68)
  glow(pen, w * 1.12, h * 0.7, w * 0.85, h * 0.3, fade(accent, 0.16), 0.96)
  glow(pen, w * -0.14, h * 0.62, w * 0.75, h * 0.3, fade('#4a5cff', 0.11), 0.96)
}

function band(pen: Pen, w: number, h: number): void {
  const { ctx, accent } = pen
  const y = h - BAND
  ctx.strokeStyle = fade(INK.ink, 0.12)
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(MARGIN, y)
  ctx.lineTo(w - MARGIN, y)
  ctx.stroke()
  ctx.font = `400 30px ${NEON}`
  ctx.textAlign = 'center'
  ctx.fillStyle = mix(INK.soft, accent, 0.25)
  ctx.fillText('PartyGames', w / 2, y + BAND / 2 + 10)
}

/** Peint la carte entière sur un canvas déjà à ses dimensions. */
export function paintCard(pen: Pen, { shape, blocks }: Card): void {
  const { ctx } = pen
  const { w, h } = SHAPES[shape]
  backdrop(pen, w, h)
  band(pen, w, h)
  const width = w - MARGIN * 2
  const { scale, rows } = arrange(
    (room) =>
      blocks.map((block) => {
        const min = block.height(pen, room)
        return { min, max: Math.max(min, block.most?.(pen, room) ?? min) }
      }),
    width,
    h - BAND - MARGIN * 1.75,
  )
  ctx.save()
  ctx.translate(MARGIN, MARGIN)
  ctx.scale(scale, scale)
  blocks.forEach((block, i) => {
    const { y, h: height } = rows[i]!
    ctx.save()
    ctx.translate(0, y)
    block.paint(pen, width / scale, height)
    ctx.restore()
  })
  ctx.restore()
}

/** Une image qui tarde ou qui manque ne retient pas la carte. */
const PATIENCE = 2_500

async function loadImage(source: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = source
  await Promise.race([
    image.decode(),
    new Promise((_, reject) => setTimeout(() => reject(new Error('Image trop lente')), PATIENCE)),
  ])
  return image
}

/** Selfies présents sur ce téléphone. Les absents et les illisibles sont laissés de côté. */
export async function loadFaces(
  players: readonly Player[],
  find: (mark: string) => string | undefined = photoOf,
): Promise<Map<PlayerId, HTMLImageElement>> {
  const faces = new Map<PlayerId, HTMLImageElement>()
  await Promise.all(
    players.map(async ({ id, photo }) => {
      const source = photo && find(photo)
      if (!source) return
      try {
        faces.set(id, await loadImage(source))
      } catch {
        // L'avatar prendra sa place.
      }
    }),
  )
  return faces
}

/** Le canvas n'attend pas les polices : il écrirait avec une autre. */
async function loadFonts(): Promise<void> {
  await Promise.allSettled(
    [`400 40px ${NEON}`, `600 40px ${SANS}`, `800 40px ${SANS}`].map((font) =>
      document.fonts.load(font),
    ),
  )
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w)
  canvas.height = Math.round(h)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Dessin impossible sur ce téléphone')
  ctx.imageSmoothingQuality = 'high'
  return [canvas, ctx]
}

/** Transforme un canvas en fichier, puis rend sa mémoire : iOS la compte au plus juste. */
export async function toFile(
  canvas: HTMLCanvasElement,
  name: string,
  type: 'image/png' | 'image/jpeg' = 'image/png',
): Promise<File> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92))
  canvas.width = 0
  canvas.height = 0
  if (!blob) throw new Error('Image trop grande pour ce téléphone')
  return new File([blob], name, { type })
}

/**
 * La carte en PNG : net sur les textes et les traits, et lu partout. Safari ne
 * sait pas écrire de WebP.
 */
export async function renderCard(card: Card): Promise<File> {
  const [faces] = await Promise.all([loadFaces(card.players), loadFonts()])
  const { w, h } = SHAPES[card.shape]
  const [canvas, ctx] = makeCanvas(w, h)
  paintCard({ ctx, accent: card.game.accent, faces }, card)
  return toFile(canvas, `partygames-${card.game.id}.png`)
}
