/**
 * Selfies des joueurs. Un joueur ne transporte que l'empreinte de sa photo :
 * l'image, elle, ne voyage et ne se range qu'une seule fois.
 */

/** Côté du portrait, en pixels : net sur un écran de passage, 6 à 7 Ko en JPEG. */
export const PHOTO_SIZE = 192
/**
 * Longueur maximale de l'image encodée, soit 12 Ko. Un selfie tient ainsi dans
 * un seul paquet PeerJS (16 300 octets) : il n'y a rien à découper ni à recoller.
 */
export const PHOTO_MAX = 16_000

const PORTRAIT = /^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/]+={0,2}$/

/** Une image reçue du réseau ne s'affiche que si elle a la forme et la taille attendues. */
export function isPhoto(data: unknown): data is string {
  return typeof data === 'string' && data.length <= PHOTO_MAX && PORTRAIT.test(data)
}

export function isMark(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9]{6,12}$/.test(value)
}

/** Empreinte courte du contenu (cyrb53) : même image, même empreinte. */
export function photoMark(data: string): string {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < data.length; i++) {
    const code = data.charCodeAt(i)
    a = Math.imul(a ^ code, 2654435761)
    b = Math.imul(b ^ code, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, '0')
}
