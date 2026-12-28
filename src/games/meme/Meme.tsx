import { useEffect, useState } from 'react'
import { cx } from '@/lib/cx'
import { captionOf, letter, STYLES, type Measure } from './lettering'
import { PHOTOS } from './photos'
import { templateOf, type Zone } from './templates'

let ready = false
/** La police des capitales, chargée à la première image. L'autre est déjà dans le téléphone. */
export const fonts = document.fonts.load('40px Anton').then(
  () => {
    widths.clear()
    ready = true
  },
  () => {},
)

const pen = document.createElement('canvas').getContext('2d')
const widths = new Map<string, number>()

export const measure: Measure = (text, look) => {
  const key = look + text
  const known = widths.get(key)
  if (known !== undefined) return known
  const { font, weight } = STYLES[look]
  if (pen) pen.font = `${weight} 100px ${font}, sans-serif`
  const width = (pen?.measureText(text).width ?? text.length * 55) / 100
  widths.set(key, width)
  return width
}

/** Redessine une fois la police arrivée : les largeurs changent. */
function useFonts() {
  const [loaded, setLoaded] = useState(ready)
  useEffect(() => {
    if (!loaded) void fonts.then(() => setLoaded(true))
  }, [loaded])
}

function Caption({ zone, text }: { zone: Zone; text: string }) {
  const layout = letter(text, zone, measure)
  if (!layout) return null
  const { font, weight, fill, outline } = STYLES[zone.look]
  const { size, x, lines } = layout
  return (
    <g
      transform={zone.tilt ? `rotate(${zone.tilt} ${x} ${zone.y + zone.h / 2})` : undefined}
      fontFamily={`${font}, sans-serif`}
      fontWeight={weight}
      fontSize={size}
      letterSpacing={0}
      textAnchor="middle"
      fill={fill}
      stroke={outline ? '#000' : 'none'}
      strokeWidth={outline * size}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {lines.map(({ text: line, y }) => (
        <text key={y} x={x} y={y}>
          {line}
        </text>
      ))}
    </g>
  )
}

interface Props {
  template: string
  texts: readonly string[]
  /** Tient tout entier dans un carré, quel que soit son format. */
  boxed?: boolean
  className?: string
}

/** La photo, et les légendes des joueurs. */
export function Meme({ template, texts, boxed, className }: Props) {
  useFonts()
  const { id, nom, w, h, zones } = templateOf(template)
  const captions = zones.map((_, i) => captionOf(texts, i))
  return (
    <div
      role="img"
      aria-label={[nom, ...captions.filter(Boolean)].join(', ')}
      style={{ aspectRatio: `${w} / ${h}`, width: boxed && w < h ? `${(w / h) * 100}%` : undefined }}
      className={cx('relative w-full overflow-hidden rounded-3xl bg-white/7', className)}
    >
      <img src={PHOTOS[id]} alt="" draggable={false} className="absolute inset-0 size-full" />
      <svg viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 size-full">
        {zones.map((zone, i) => (
          <Caption key={zone.nom} zone={zone} text={captions[i]!} />
        ))}
      </svg>
    </div>
  )
}
