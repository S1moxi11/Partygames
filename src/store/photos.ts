import { create } from 'zustand'
import { isPhoto, photoMark } from '@/core/photo'
import { load, remove, save, savedKeys } from '@/lib/storage'

const PREFIX = 'photo:'

/** Images connues, par empreinte. Celles des autres joueurs ne sont jamais enregistrées. */
export const usePhotos = create<{ images: Record<string, string> }>(() => ({
  images: Object.fromEntries(
    savedKeys(PREFIX).flatMap((key) => {
      const data = load<string>(key)
      return isPhoto(data) ? [[key.slice(PREFIX.length), data]] : []
    }),
  ),
}))

/** Garde une image en mémoire, le temps de la soirée. */
export function showPhoto(mark: string, data: string): void {
  usePhotos.setState(({ images }) => ({ images: { ...images, [mark]: data } }))
}

/** Enregistre sur ce téléphone une photo qui vient d'y être prise. */
export function keepPhoto(data: string): string {
  const mark = photoMark(data)
  save(PREFIX + mark, data)
  showPhoto(mark, data)
  return mark
}

/** Oublie les photos enregistrées que plus personne n'utilise. */
export function prunePhotos(used: ReadonlySet<string>): void {
  for (const key of savedKeys(PREFIX)) {
    if (!used.has(key.slice(PREFIX.length))) remove(key)
  }
}

export const photoOf = (mark: string): string | undefined => usePhotos.getState().images[mark]
