/** Minuscules, sans accents, sans ponctuation, espaces réduits. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const ARTICLES = new Set([
  'le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd', 'au', 'aux', 'mon', 'ma', 'mes',
])

/** Comme `normalize`, mais sans les articles placés en tête. */
export function stripArticles(text: string): string {
  const words = normalize(text).split(' ')
  while (words.length > 1 && ARTICLES.has(words[0] as string)) words.shift()
  return words.join(' ')
}

/** Rapproche singulier et pluriel : « chats » et « chat » sont un doublon. */
export function answerKey(text: string): string {
  return stripArticles(text)
    .split(' ')
    .map((word) => (word.length > 3 ? word.replace(/(?:s|x)$/, '') : word))
    .join(' ')
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(
        (previous[j] as number) + 1,
        (current[j - 1] as number) + 1,
        (previous[j - 1] as number) + cost,
      )
    }
    previous = current
  }
  return previous[b.length] as number
}

/** Tolère accents, articles, pluriels et petites fautes de frappe. */
export function sameAnswer(guess: string, target: string): boolean {
  const a = answerKey(guess)
  const b = answerKey(target)
  if (!a || !b) return false
  if (a === b || a.replace(/ /g, '') === b.replace(/ /g, '')) return true
  const tolerance = b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0
  return tolerance > 0 && a[0] === b[0] && levenshtein(a, b) <= tolerance
}

/** La réponse commence-t-elle par la lettre ? L'article ne compte pas. */
export function startsWithLetter(answer: string, letter: string): boolean {
  const wanted = normalize(letter)
  if (!wanted) return false
  return normalize(answer).startsWith(wanted) || stripArticles(answer).startsWith(wanted)
}

export function clean(text: unknown, max: number): string {
  if (typeof text !== 'string') return ''
  // Array.from respecte les emojis : on ne coupe jamais un caractère en deux.
  return Array.from(text.replace(/\s+/g, ' ').trim()).slice(0, max).join('')
}
