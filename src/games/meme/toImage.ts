import { captionOf, letter, STYLES } from './lettering'
import { fonts, measure } from './Meme'
import { PHOTOS } from './photos'
import { SIZE, templateOf } from './templates'

/** Grand côté de l'image enregistrée : net sur tous les écrans, léger à partager. */
const PIXELS = 1080

/** La photo et ses légendes, réunies dans un fichier à garder ou à partager. */
export async function memeToFile(template: string, texts: readonly string[]): Promise<File> {
  const { id, w, h, zones } = templateOf(template)
  const photo = new Image()
  photo.src = PHOTOS[id] ?? ''
  await Promise.all([photo.decode(), fonts])

  const scale = PIXELS / SIZE
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Dessin impossible sur ce téléphone')
  context.imageSmoothingQuality = 'high'
  context.drawImage(photo, 0, 0, canvas.width, canvas.height)
  context.scale(scale, scale)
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

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
  if (!blob) throw new Error('Image trop grande pour ce téléphone')
  return new File([blob], `meme-${id}.jpg`, { type: 'image/jpeg' })
}
