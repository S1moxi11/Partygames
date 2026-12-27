export interface Measures {
  /** Fenêtre telle que le CSS la voit (100dvh). */
  width: number
  height: number
  screen: { width: number; height: number }
  /** Hauteur de la barre d'état, quand la page passe dessous. */
  top: number
}

/**
 * iPhone, application installée : tout l'écran est à nous, mais iOS l'annonce
 * parfois amputé de la barre d'état, 793 px au lieu de 852 sur un iPhone 15.
 * Renvoie la vraie hauteur dans les deux cas, et rien si la fenêtre est plus
 * petite pour une autre raison, comme le clavier.
 */
export function fullHeight({ width, height, screen, top }: Measures): number | null {
  const sides = [screen.width, screen.height]
  const full = height >= width ? Math.max(...sides) : Math.min(...sides)
  const missing = full - height
  const whole = Math.abs(missing) <= 2
  const amputated = Math.abs(missing - top) <= 2
  return top > 0 && (whole || amputated) ? full : null
}
