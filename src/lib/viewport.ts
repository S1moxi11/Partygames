import { useSyncExternalStore } from 'react'

/** En dessous, ce n'est qu'une barre d'outils du navigateur qui apparaît. */
const KEYBOARD_MIN = 150

let typing = false
const listeners = new Set<() => void>()

/**
 * Hauteur réellement visible. Sur iPhone, le clavier recouvre la page sans la
 * redimensionner : on suit donc `visualViewport` pour garder les boutons visibles.
 */
export function trackViewport(): void {
  const { visualViewport: view } = window
  if (!view) return
  const root = document.documentElement
  let width = 0
  let tallest = 0
  const apply = () => {
    root.style.setProperty('--app-h', `${Math.round(view.height)}px`)
    root.style.setProperty('--app-y', `${Math.round(view.offsetTop)}px`)

    // Le clavier se devine : la fenêtre perd d'un coup beaucoup de hauteur.
    if (view.width !== width) tallest = 0
    width = view.width
    tallest = Math.max(tallest, view.height)
    const open = tallest - view.height > KEYBOARD_MIN
    if (open === typing) return
    typing = open
    for (const notify of listeners) notify()
  }
  apply()
  view.addEventListener('resize', apply)
  view.addEventListener('scroll', apply)
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

/** Vrai quand le clavier du téléphone occupe le bas de l'écran. */
export function useKeyboard(): boolean {
  return useSyncExternalStore(subscribe, () => typing)
}

/** Safari ignore `user-scalable=no` : le pincement est bloqué à la main. */
export function blockPinchZoom(): void {
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, (event) => event.preventDefault(), { passive: false })
  }
}
