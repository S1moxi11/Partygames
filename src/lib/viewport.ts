import { useSyncExternalStore } from 'react'

/** En dessous, ce n'est qu'une barre d'outils du navigateur qui apparaît. */
const KEYBOARD_MIN = 150

const TEXT_FIELD = 'textarea, input:not([type=checkbox], [type=radio], [type=file], [type=range])'

let typing = false
const listeners = new Set<() => void>()

/**
 * Le CSS donne les hauteurs (index.css). On ne les corrige que pour le clavier,
 * qui sur iPhone recouvre la page sans la redimensionner : le jeu se range alors
 * dans ce qui reste visible.
 */
export function trackViewport(): void {
  const { visualViewport: view } = window
  if (!view) return
  const { style } = document.documentElement
  let width = 0
  let tallest = 0
  /** Hauteur laissée par le clavier ouvert, 0 quand il est rangé. */
  let left = 0

  const set = (name: string, value: string | null) => {
    if (value === null) style.removeProperty(name)
    else style.setProperty(name, value)
  }

  const apply = () => {
    if (view.width !== width) tallest = 0
    width = view.width
    tallest = Math.max(tallest, view.height)

    // Le clavier se devine : un champ est actif et la fenêtre a perdu beaucoup de hauteur.
    const editing = document.activeElement?.matches(TEXT_FIELD) ?? false
    const open = editing && tallest - view.height > KEYBOARD_MIN
    set('--app-h', open ? `${Math.round(view.height)}px` : null)
    // iOS fait glisser la page sous le clavier, la fenêtre visible, ou les deux.
    set('--app-y', open ? `${Math.round(view.offsetTop + window.scrollY)}px` : null)
    // Le clavier recouvre les barres du bas : inutile de leur garder une place.
    set('--safe-bottom', open ? '0px' : null)
    set('--bar-h', open ? '0px' : null)

    // La page ne défile jamais, mais iOS la laisse parfois décalée, après le clavier surtout.
    if (!open && window.scrollY !== 0) window.scrollTo(0, 0)

    const before = left
    left = open ? view.height : 0
    if (open !== typing) {
      typing = open
      for (const notify of listeners) notify()
    }
    // La page vient de rétrécir : le champ actif a pu passer sous le clavier.
    if (open && left !== before) requestAnimationFrame(reveal)
  }

  apply()
  view.addEventListener('resize', apply)
  view.addEventListener('scroll', apply)
  window.addEventListener('scroll', apply)
  // Passer d'un champ à l'autre ne redimensionne pas toujours la fenêtre.
  document.addEventListener('focusin', apply)
  document.addEventListener('focusout', () => setTimeout(apply, 60))
}

/** Hauteurs annoncées par le navigateur, à lire dans les réglages quand l'affichage cloche. */
export function measureScreen(): string {
  const probe = document.createElement('div')
  probe.style.cssText = 'position:absolute;visibility:hidden;width:0'
  document.body.append(probe)
  const read = (height: string) => {
    probe.style.height = height
    return Math.round(probe.getBoundingClientRect().height)
  }
  const text = [
    `écran ${screen.width} × ${screen.height}`,
    `fenêtre ${innerHeight}`,
    `dvh ${read('100dvh')}, lvh ${read('100lvh')}`,
    `marges ${read('env(safe-area-inset-top)')} et ${read('env(safe-area-inset-bottom)')}`,
  ].join(' · ')
  probe.remove()
  return text
}

/** Ramène à l'écran le champ actif, ou l'ensemble `data-reveal` dont il fait partie. */
function reveal(): void {
  const field = document.activeElement
  const target = field?.closest('[data-reveal]') ?? field
  target?.scrollIntoView({ block: 'nearest' })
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
