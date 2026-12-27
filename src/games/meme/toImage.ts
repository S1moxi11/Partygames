import { captionOf, letter, STYLES } from './lettering'
import { fonts, measure } from './Meme'
import { SIZE, templateOf } from './templates'

/** Côté de l'image enregistrée : net sur tous les écrans, léger à partager. */
const PIXELS = 1080

/**
 * Le dessin passe par une image SVG, les légendes sont réécrites par-dessus :
 * un SVG transformé en image n'a pas accès aux polices de la page.
 */
export async function memeToFile(
  art: SVGSVGElement,
  template: string,
  texts: readonly string[],
): Promise<File> {
  const copy = art.cloneNode(true) as SVGSVGElement
  copy.querySelector('[data-legendes]')?.remove()
  copy.removeAttribute('class')
  copy.setAttribute('width', String(PIXELS))
  copy.setAttribute('height', String(PIXELS))
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`
  await Promise.all([image.decode(), fonts])

  const canvas = document.createElement('canvas')
  canvas.width = PIXELS
  canvas.height = PIXELS
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Dessin impossible sur ce téléphone')
  context.drawImage(image, 0, 0, PIXELS, PIXELS)
  context.scale(PIXELS / SIZE, PIXELS / SIZE)
  context.textAlign = 'center'
  context.lineJoin = 'round'

  templateOf(template).zones.forEach((zone, i) => {
    const layout = letter(captionOf(texts, zone, i), zone, measure)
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

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Image trop grande pour ce téléphone')
  return new File([blob], `meme-${template}.png`, { type: 'image/png' })
}
