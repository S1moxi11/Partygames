import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { load, remove, save } from '@/lib/storage'
import type { Page } from './engine'

const KEY = 'brouillon-telephone'
const FRESH = 10 * 60_000

interface Saved<T> {
  id: string
  value: T
  at: number
}

/** Empreinte de la page reçue : deux parties différentes ne se mélangent pas. */
export function pageMark(page: Page | null): string {
  if (!page) return 'depart'
  return page.kind === 'texte' ? page.text : `${page.art.length}:${page.art[0]?.d.slice(0, 16) ?? ''}`
}

/**
 * Travail en cours, gardé sur le téléphone et envoyé de temps en temps à
 * l'hôte : ni un rechargement ni une batterie vide ne font tout perdre.
 */
export function useDraft<T>(id: string, empty: T, push: ((value: T) => void) | null) {
  const [value, setValue] = useState<T>(() => {
    const saved = load<Saved<T>>(KEY)
    return saved?.id === id && Date.now() - saved.at < FRESH ? saved.value : empty
  })
  const pushed = useRef(0)
  const share = useEffectEvent(() => {
    pushed.current = Date.now()
    push?.(value)
  })

  useEffect(() => {
    if (value === empty) return
    const wait = Math.max(400, 2_500 - (Date.now() - pushed.current))
    const timer = setTimeout(() => share(), wait)
    return () => clearTimeout(timer)
  }, [value, empty])

  return {
    value,
    change(next: T) {
      setValue(next)
      save(KEY, { id, value: next, at: Date.now() } satisfies Saved<T>)
    },
    forget: () => remove(KEY),
  }
}
