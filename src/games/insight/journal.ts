import { recall, remember } from '@/lib/storage'
import type { Moment } from './souvenir'

const KEY = 'insight'

export interface Journal {
  match: string
  moments: Moment[]
}

/** Range les révélations d'une question. Une autre partie efface la précédente. */
export function addMoments(
  journal: Journal | null,
  match: string,
  moments: readonly Moment[],
): Journal {
  const before = journal?.match === match ? journal.moments : []
  const index = moments[0]?.index
  return { match, moments: [...before.filter((moment) => moment.index !== index), ...moments] }
}

/**
 * Note ce que ce téléphone vient de montrer, le temps de la soirée : la mémoire
 * de session survit à un rechargement, pas à la fermeture de l'application.
 */
export function keepMoments(match: string, moments: readonly Moment[]): void {
  if (moments.length > 0) remember(KEY, addMoments(recall<Journal>(KEY), match, moments))
}

export function momentsFrom(match: string): Moment[] {
  const journal = recall<Journal>(KEY)
  return journal?.match === match ? journal.moments : []
}
