/** Découpage d'un texte en lignes, pour tout ce qui se dessine hors du HTML. */

export interface Word {
  text: string
  width: number
}

/** La ponctuation double française ne part jamais seule à la ligne. */
export function tidy(text: string): string {
  return text
    .trim()
    .replace(/ +([?!:;»])/g, '\u00a0$1')
    .replace(/« +/g, '«\u00a0')
}

/** Remplit chaque ligne au maximum. */
export function fill(words: readonly Word[], space: number, room: number): Word[][] {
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
export function balance(words: readonly Word[], space: number, room: number): Word[][] {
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
export function split(text: string, room: number, width: (text: string) => number): string[] {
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

interface Options {
  /** Au-delà, le texte se termine par des points de suspension. */
  max?: number
  /** Lignes de longueurs voisines, pour un titre. */
  balanced?: boolean
}

/** Lignes d'un texte dans une largeur donnée. Aucune ne dépasse. */
export function wrap(
  text: string,
  room: number,
  width: (text: string) => number,
  { max = Infinity, balanced = false }: Options = {},
): string[] {
  const words = tidy(text)
    .split(/[ \t\n]+/)
    .filter(Boolean)
    .flatMap((word) => split(word, room, width))
    .map((word): Word => ({ text: word, width: width(word) }))
  if (words.length === 0) return []
  const space = width(' ')
  const full = fill(words, space, room)
  const lines = (balanced && full.length <= max ? balance(words, space, room) : full).map((line) =>
    line.map((word) => word.text).join(' '),
  )
  if (lines.length <= max) return lines
  let last = Array.from(lines[max - 1]!)
  while (last.length > 0 && width(`${last.join('').trimEnd()}…`) > room) last = last.slice(0, -1)
  return [...lines.slice(0, max - 1), `${last.join('').trimEnd()}…`]
}
