import { useSyncExternalStore } from 'react'
import { fullHeight, type Measures } from './fullHeight'
import { isIos, isStandalone } from './install'

/** En dessous, ce n'est qu'une barre d'outils du navigateur qui apparaît. */
const KEYBOARD_MIN = 150

const TEXT_FIELD = 'textarea, input:not([type=checkbox], [type=radio], [type=file], [type=range])'

let typing = false
const listeners = new Set<() => void>()

/** Élément invisible qui mesure ce que le CSS connaît de l'écran, et prévient quand ça change. */
function createProbe(onChange: () => void): () => Measures {
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;top:0;left:0;width:0;height:100dvh;visibility:hidden;pointer-events:none;' +
    'box-sizing:content-box;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)'
  document.documentElement.append(probe)
  new ResizeObserver(onChange).observe(probe, { box: 'border-box' })
  return () => {
    const { height, paddingTop, paddingBottom } = getComputedStyle(probe)
    return {
      width: innerWidth,
      height: parseFloat(height),
      screen,
      top: parseFloat(paddingTop),
      bottom: parseFloat(paddingBottom),
    }
  }
}

/**
 * Le CSS donne la hauteur de l'application (`--app-h`, dans index.css). On ne
 * la corrige que dans deux cas : le clavier d'un iPhone, qui recouvre la page
 * sans la redimensionner, et la bande oubliée en bas de l'application installée.
 */
export function trackViewport(): void {
  const { visualViewport: view } = window
  if (!view) return
  const { style } = document.documentElement
  let width = 0
  let tallest = 0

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
    const full = open ? null : measure && fullHeight(measure())
    set('--app-h', open ? `${Math.round(view.height)}px` : full ? `${full}px` : null)
    set('--app-y', open ? `${Math.round(view.offsetTop)}px` : null)
    // Le clavier recouvre la barre d'accueil : inutile de lui garder sa place.
    set('--safe-bottom', open ? '0px' : null)

    if (open === typing) return
    typing = open
    // iOS laisse parfois la page décalée après avoir rangé le clavier.
    if (!open) window.scrollTo(0, 0)
    for (const notify of listeners) notify()
  }

  const measure = isIos() && isStandalone() ? createProbe(() => apply()) : null
  apply()
  view.addEventListener('resize', apply)
  view.addEventListener('scroll', apply)
  // Passer d'un champ à l'autre ne redimensionne pas toujours la fenêtre.
  document.addEventListener('focusin', apply)
  document.addEventListener('focusout', () => setTimeout(apply, 60))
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
