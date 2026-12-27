export interface Measures {
  /** Fenêtre telle que le CSS la voit (100dvh). */
  width: number
  height: number
  screen: { width: number; height: number }
  /** Zones sûres : barre d'état en haut, barre d'accueil en bas. */
  top: number
  bottom: number
}

/**
 * iPhone, application installée : la page passe sous la barre d'état, mais
 * selon les versions iOS l'oublie dans `innerHeight` comme dans `dvh`. Un
 * iPhone 15 annonce alors 793 px au lieu de 852, et laisse 59 px vides en bas.
 * Quand l'écart est exactement celui de la barre d'état, on croit l'écran.
 */
export function fullHeight({ width, height, screen, top, bottom }: Measures): number | null {
  const sides = [screen.width, screen.height]
  const full = height >= width ? Math.max(...sides) : Math.min(...sides)
  const missing = full - height
  const covers = top > 0 && bottom > 0
  return covers && missing > 0 && Math.abs(missing - top) <= 2 ? full : null
}
