import { decodePoints, ERASER, lengthOf, type Drawing } from '@/canvas/strokes'
import type { PlayerId } from '@/core/engine'
import type { Page, TelephoneView } from './engine'

/** Ce que racontent les cartes souvenirs. Rien n'existe avant la fin de l'album. */

interface Line {
  by: PlayerId | null
  text: string
}

export interface Step {
  by: PlayerId | null
  art: Drawing
  /** La phrase que le dessin a inspirée. `null` : la chaîne s'arrête sur le dessin. */
  said: Line | null
}

export interface Chain {
  /** Rang de la chaîne, à partir de 1, et nombre de chaînes. */
  number: number
  total: number
  /** Qui l'a commencée. */
  owner: PlayerId | null
  opening: Line | null
  steps: Step[]
}

const lineOf = (page: Page | undefined): Line | null =>
  page?.kind === 'texte' ? { by: page.by, text: page.text } : null

/** Une chaîne entière : la phrase de départ, puis chaque dessin avec sa description. */
export function chainOf(view: TelephoneView, index: number): Chain | null {
  const pages = view.phase === 'fin' ? view.books?.[index] : undefined
  if (!pages) return null
  return {
    number: index + 1,
    total: view.books!.length,
    owner: pages.find((page) => page.by)?.by ?? null,
    opening: lineOf(pages[0]),
    steps: pages.flatMap((page, i) =>
      page.kind === 'dessin' ? [{ by: page.by, art: page.art, said: lineOf(pages[i + 1]) }] : [],
    ),
  }
}

/** Travail visible sur une feuille : l'encre déposée, et un peu pour chaque trait. */
export function effortOf(art: Drawing): number {
  return art
    .filter(({ c }) => c !== ERASER)
    .reduce((sum, { d }) => sum + 0.05 + lengthOf(decodePoints(d)), 0)
}

export interface TopDrawing {
  by: PlayerId | null
  art: Drawing
  /** La phrase qu'il fallait dessiner. */
  prompt: string
}

/**
 * Les dessins les plus travaillés de la partie : d'abord le meilleur de chaque
 * chaîne, pour que toutes y soient, puis les suivants. Dans l'ordre des chaînes.
 */
export function topDrawings(view: TelephoneView, max = 6): TopDrawing[] {
  if (view.phase !== 'fin') return []
  const all = (view.books ?? []).flatMap((pages, book) =>
    pages
      .flatMap((page, at) => {
        const effort = page.kind === 'dessin' ? effortOf(page.art) : 0
        if (page.kind !== 'dessin' || effort === 0) return []
        const prompt = lineOf(pages[at - 1])?.text ?? ''
        return [{ book, at, effort, drawing: { by: page.by, art: page.art, prompt } }]
      })
      .sort((a, b) => b.effort - a.effort)
      .map((item, rank) => ({ ...item, rank })),
  )
  return all
    .sort((a, b) => Math.min(a.rank, 1) - Math.min(b.rank, 1) || b.effort - a.effort)
    .slice(0, max)
    .sort((a, b) => a.book - b.book || a.at - b.at)
    .map(({ drawing }) => drawing)
}
