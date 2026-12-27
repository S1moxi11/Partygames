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
