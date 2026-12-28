/** Tracés de la mer, communs à l'écran (SVG) et à la carte souvenir (canvas). */

/** Une case mesure dix unités du dessin. */
export const CELL = 10

/** Marges de la grille, où s'écrivent les lettres et les chiffres. */
export const frame = (size: number) => {
  const font = size * 0.32
  const margin = font * 1.5
  return { font, margin, side: size * CELL + margin + 0.6 }
}

/** Silhouette couchée, la proue à gauche. */
export function hullPath(len: number): string {
  const end = len * CELL
  return `M1 5C2.6 2.5 5 1.6 8.4 1.6H${end - 3.4}Q${end - 1} 1.6 ${end - 1} 4V6Q${end - 1} 8.4 ${end - 3.4} 8.4H8.4C5 8.4 2.6 7.5 1 5Z`
}

/** Hublots : le plus gros marque le milieu. */
export const portholes = (len: number) =>
  Array.from({ length: len }, (_, i) => ({
    x: i * CELL + CELL / 2,
    r: i === Math.floor(len / 2) ? 1.7 : 1.05,
  }))

/** Rayon du disque de chaque victime, quand plusieurs partagent une case. */
export const victimRadius = (index: number, count: number) => 4 - index * (3 / count)

export const crossPath = (x: number, y: number) => `m${x - 1.9} ${y - 1.9} 3.8 3.8m0-3.8-3.8 3.8`

export const SEA_STOPS = [
  [0, '#0d3558'],
  [0.6, '#08203a'],
  [1, '#050f20'],
] as const
