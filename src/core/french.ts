/** Voyelle ou h muet : « Inès », « Hugo », « Yves », mais pas « Yann » ni « Hamza ». */
const VOWEL = /^(?:[aeiouàâäéèêëîïôöùûüœæ]|y(?![aeiouéè])|h(?!a))/i

export const isElided = (word: string): boolean => VOWEL.test(word)

/** « de Léa », « d’Inès ». */
export function ofName(name: string): string {
  return isElided(name) ? `d’${name}` : `de ${name}`
}

/** Remplace « {nom} » dans une phrase, avec les élisions que le prénom demande. */
export function withName(text: string, name: string): string {
  return text
    .replace(/\b([dDqQ]u?)e \{nom\}/g, isElided(name) ? `$1’${name}` : `$1e ${name}`)
    .replaceAll('{nom}', name)
}

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

/** Soude « de », « à » ou « que » au déterminant qui suit : « de » + « le chat » → « du chat ». */
function weld(link: string, words: string): string {
  if (link !== 'que') {
    const [le, les] = link === 'de' ? ['du', 'des'] : ['au', 'aux']
    if (words.startsWith('le ')) return le + words.slice(2)
    if (words.startsWith('les ')) return les + words.slice(3)
  }
  if (link === 'à') return `à ${words}`
  // « de » avale « des » : « peur de miettes ».
  const rest = link === 'de' ? words.replace(/^des /, '') : words
  return isElided(rest) ? `${link.slice(0, -1)}’${rest}` : `${link} ${rest}`
}

export const BLANK = '___'

export interface Piece {
  text: string
  /** Rang du trou que ce morceau remplit. `null` : le texte de la phrase. */
  blank: number | null
}

/**
 * Complète une phrase à trous avec des groupes nominaux, contractions et
 * majuscules comprises. Un trou encore vide donne un morceau sans texte.
 */
export function fillBlanks(sentence: string, words: readonly string[]): Piece[] {
  const pieces: Piece[] = []
  const parts = sentence.split(BLANK)
  parts.forEach((part, i) => {
    const word = words[i]
    if (i === parts.length - 1 || !word) {
      pieces.push({ text: part, blank: null })
      if (i < parts.length - 1) pieces.push({ text: '', blank: i })
      return
    }
    const link = /(?:^|[\s’«])(de|à|que)\s$/.exec(part)?.[1]
    const welded = link && weld(link, word)
    // Sans contraction ni élision, le mot de liaison reste dans la phrase.
    if (welded && welded !== `${link} ${word}`) {
      pieces.push({ text: part.slice(0, -link!.length - 1), blank: null })
      pieces.push({ text: welded, blank: i })
      return
    }
    // En tête de phrase ou de citation, la carte prend une majuscule.
    const first = /(?:^|[.?!…]\s|«\s)$/.test(part)
    pieces.push({ text: part, blank: null })
    pieces.push({ text: first ? capital(word) : word, blank: i })
  })
  return pieces.filter(({ text, blank }) => text || blank !== null)
}
