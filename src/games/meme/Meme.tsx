import { useEffect, useState, type Ref } from 'react'
import { cx } from '@/lib/cx'
import { ART } from './art'
import { captionOf, letter, STYLES, type Measure } from './lettering'
import { SIZE, templateOf, type TemplateId, type Zone } from './templates'

let ready = false
/** Les deux polices des légendes, chargées à la première image. */
export const fonts = Promise.all([
  document.fonts.load('40px Anton'),
  document.fonts.load('800 40px Bricolage'),
]).then(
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

/** Redessine une fois les polices arrivées : les largeurs changent. */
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
  className?: string
  ref?: Ref<SVGSVGElement>
}

/** Le dessin et ses légendes. */
export function Meme({ template, texts, className, ref }: Props) {
  useFonts()
  const { id, nom, zones } = templateOf(template)
  const Art = ART[id as TemplateId]
  const captions = zones.map((zone, i) => captionOf(texts, zone, i))
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={[nom, ...captions.filter(Boolean)].join(', ')}
      className={cx('block aspect-square w-full overflow-hidden rounded-3xl', className)}
    >
      <Art />
      <g data-legendes="">
        {zones.map((zone, i) => (
          <Caption key={zone.nom} zone={zone} text={captions[i]!} />
        ))}
      </g>
    </svg>
  )
}
