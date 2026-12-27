import { PHOTO_MAX, PHOTO_SIZE } from '@/core/photo'

/** Qualités JPEG essayées l'une après l'autre, jusqu'à tenir dans la limite. */
const QUALITIES = [0.65, 0.5, 0.35, 0.2]

function square(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponible')
  ctx.imageSmoothingQuality = 'high'
  return [canvas, ctx]
}

interface Framing {
  /** Garde l'image telle qu'on se voit dans un miroir. */
  mirror?: boolean
  /** Part du trop-plein coupée en haut (ou à gauche) : 0,5 cadre au centre. */
  offset?: number
}

/**
 * Recadre en carré, réduit et compresse une image. JPEG plutôt que WebP :
 * Safari ne sait pas encoder le second et rendrait un PNG dix fois plus lourd.
 */
export function makePortrait(
  source: CanvasImageSource,
  width: number,
  height: number,
  { mirror = false, offset = 0.5 }: Framing = {},
): string {
  const side = Math.min(width, height)
  const x = (width - side) * 0.5
  const y = (height - side) * offset

  // Réduire en deux temps évite le crénelage des très grandes images.
  const [half, first] = square(PHOTO_SIZE * 2)
  if (mirror) {
    first.translate(half.width, 0)
    first.scale(-1, 1)
  }
  first.drawImage(source, x, y, side, side, 0, 0, half.width, half.height)
  const [canvas, ctx] = square(PHOTO_SIZE)
  // Un PNG transparent deviendrait noir en JPEG.
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE)
  ctx.drawImage(half, 0, 0, PHOTO_SIZE, PHOTO_SIZE)

  for (const quality of QUALITIES) {
    const data = canvas.toDataURL('image/jpeg', quality)
    if (data.length <= PHOTO_MAX) return data
  }
  throw new Error('Image trop lourde')
}

/** Portrait tiré d'une photo de la galerie. */
export async function importPortrait(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    // Sur une photo en hauteur, le visage est plutôt dans le tiers supérieur.
    return makePortrait(image, width, height, { offset: 0.3 })
  } finally {
    URL.revokeObjectURL(url)
  }
}
