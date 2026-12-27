import { useSyncExternalStore } from 'react'
import { fullHeight, type Measures } from './fullHeight'
import { isIphone, isStandalone } from './install'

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
    'box-sizing:content-box;padding-top:env(safe-area-inset-top)'
  document.documentElement.append(probe)
  new ResizeObserver(onChange).observe(probe, { box: 'border-box' })
  return () => {
    const { height, paddingTop } = getComputedStyle(probe)
    return {
      width: innerWidth,
      height: parseFloat(height),
      screen,
      top: parseFloat(paddingTop),
    }
  }
}

/**
 * Le CSS donne les hauteurs (`--screen-h` et `--app-h`, dans index.css). On ne les
 * corrige que sur iPhone : quand le clavier recouvre la page sans la redimensionner,
 * et par sûreté dans l'application installée, où l'écran a une hauteur connue.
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
    const full = measure && fullHeight(measure())
    set('--screen-h', full ? `${full}px` : null)
    set('--app-h', open ? `${Math.round(view.height)}px` : null)
    set('--app-y', open ? `${Math.round(view.offsetTop)}px` : null)
    // Le clavier recouvre la barre d'accueil : inutile de lui garder sa place.
    set('--safe-bottom', open ? '0px' : null)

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

  const measure = isIphone() && isStandalone() ? createProbe(() => apply()) : null
  apply()
  view.addEventListener('resize', apply)
  view.addEventListener('scroll', apply)
  window.addEventListener('scroll', apply)
  // Passer d'un champ à l'autre ne redimensionne pas toujours la fenêtre.
  document.addEventListener('focusin', apply)
  document.addEventListener('focusout', () => setTimeout(apply, 60))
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
