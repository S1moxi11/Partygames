import type { Zone } from './templates'

/**
 * Mise en page des légendes. Le même calcul sert à l'écran et à l'image
 * enregistrée : elles se ressemblent donc au pixel près.
 */
interface Style {
  font: string
  weight: number
  caps: boolean
  fill: string
  /** Contour, en fraction de la taille du texte. */
  outline: number
  /** Interligne, et hauteur des capitales. */
  line: number
  cap: number
}

export const STYLES: Record<Zone['look'], Style> = {
  choc: { font: 'Anton', weight: 400, caps: true, fill: '#fff', outline: 0.17, line: 1.2, cap: 0.86 },
  encre: { font: 'Bricolage', weight: 800, caps: false, fill: '#1c1430', outline: 0, line: 1.14, cap: 0.66 },
  craie: { font: 'Bricolage', weight: 800, caps: false, fill: '#fff', outline: 0, line: 1.14, cap: 0.66 },
}

/** En dessous, plus personne ne lit. */
export const SMALLEST = 13

export interface Lettering {
  size: number
  /** Milieu horizontal des lignes, et ligne de base de chacune. */
  x: number
  lines: { text: string; y: number }[]
}

/** Largeur d'un texte écrit à la taille 1. */
export type Measure = (text: string, look: Zone['look']) => number

interface Word {
  text: string
  width: number
}

/** Remplit chaque ligne au maximum. */
function fill(words: readonly Word[], space: number, room: number): Word[][] {
  const lines: Word[][] = []
  let width = 0
  for (const word of words) {
    const last = lines.at(-1)
    if (last && width + space + word.width <= room) {
      last.push(word)
      width += space + word.width
    } else {
      lines.push([word])
      width = word.width
    }
  }
  return lines
}

/** Le même nombre de lignes, mais de longueurs voisines. */
function balance(words: readonly Word[], space: number, room: number): Word[][] {
  const { length } = fill(words, space, room)
  let low = Math.max(...words.map(({ width }) => width))
  let high = room
  while (high - low > 0.05) {
    const middle = (low + high) / 2
    if (fill(words, space, middle).length > length) low = middle
    else high = middle
  }
  return fill(words, space, high)
}

/** Coupe un mot interminable : mieux vaut une césure qu'un débordement. */
function split(text: string, room: number, width: (text: string) => number): string[] {
  if (width(text) <= room) return [text]
  const parts: string[] = []
  let part = ''
  for (const letter of text) {
    if (part && width(part + letter) > room) {
      parts.push(part)
      part = ''
    }
    part += letter
  }
  return [...parts, part]
}

/** Trouve la plus grande taille qui tient dans la zone. `null` : rien à écrire. */
export function letter(text: string, zone: Zone, measure: Measure): Lettering | null {
  const style = STYLES[zone.look]
  // La ponctuation double française ne part jamais seule à la ligne.
  const tidy = text
    .trim()
    .replace(/ +([?!:;»])/g, '\u00a0$1')
    .replace(/« +/g, '«\u00a0')
  if (!tidy) return null
  const width = (value: string) => measure(value, zone.look)
  const words = (style.caps ? tidy.toLocaleUpperCase('fr') : tidy)
    .split(/[ \t\n]+/)
    .flatMap((word) => split(word, zone.w / SMALLEST, width))
    .map((word): Word => ({ text: word, width: width(word) }))
  const space = width(' ')
  const widest = Math.max(...words.map((word) => word.width))

  let size = zone.size
  while (size > SMALLEST) {
    const fits = widest * size <= zone.w
    if (fits && fill(words, space, zone.w / size).length * style.line * size <= zone.h) break
    size -= 1
  }

  const lines = balance(words, space, zone.w / size)
  const step = style.line * size
  const spare = zone.h - lines.length * step
  const top = zone.y + (zone.align === 'haut' ? 0 : zone.align === 'bas' ? spare : spare / 2)
  return {
    size,
    x: zone.x + zone.w / 2,
    lines: lines.map((line, i) => ({
      text: line.map((word) => word.text).join(' '),
      y: top + (i + 0.5) * step + (style.cap * size) / 2,
    })),
  }
}

/** Texte réellement affiché dans une zone. */
export const captionOf = (texts: readonly string[], zone: Zone, index: number): string =>
  texts[index]?.trim() || zone.defaut || ''
