import { balance, fill, split, tidy, type Word } from '@/lib/wrap'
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
  encre: { font: 'Arial, Helvetica', weight: 700, caps: false, fill: '#000', outline: 0, line: 1.15, cap: 0.7 },
  craie: { font: 'Arial, Helvetica', weight: 700, caps: false, fill: '#fff', outline: 0, line: 1.15, cap: 0.7 },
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

/** Trouve la plus grande taille qui tient dans la zone. `null` : rien à écrire. */
export function letter(text: string, zone: Zone, measure: Measure): Lettering | null {
  const style = STYLES[zone.look]
  const written = tidy(text)
  if (!written) return null
  const width = (value: string) => measure(value, zone.look)
  const words = (style.caps ? written.toLocaleUpperCase('fr') : written)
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

/** Texte affiché dans une zone : celui du joueur, ou rien. */
export const captionOf = (texts: readonly string[], index: number): string =>
  texts[index]?.trim() ?? ''
