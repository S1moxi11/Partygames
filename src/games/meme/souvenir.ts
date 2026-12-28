import type { Player, PlayerId } from '@/core/engine'
import type { Meme, MemeView, Note } from './engine'

/** Ce que raconte la carte d'un mème. Il n'est signé qu'une fois les votes comptés. */
export interface MemeRecap {
  title: string
  author: PlayerId
  template: string
  texts: string[]
  /** « 3 Génial, 1 Bof » */
  votes: string
  points: number
  /** Les trois meilleurs scores, sur le mème de la soirée seulement. */
  podium: { id: PlayerId; rank: number; points: number }[]
}

const NAMES: [Note, string][] = [
  ['up', 'Génial'],
  ['meh', 'Bof'],
  ['down', 'Nul'],
]

export function recapOf(
  view: Pick<MemeView, 'phase' | 'results' | 'scores'>,
  meme: Meme,
  players: readonly Player[],
): MemeRecap | null {
  const { phase, results, scores } = view
  if (phase !== 'podium' && phase !== 'fin') return null
  const top = results[0] === meme && meme.points > 0
  const evening = phase === 'fin' && top
  const points = (id: PlayerId) => scores[id] ?? 0
  const sorted = players
    .filter(({ id }) => points(id) > 0)
    .sort((a, b) => points(b.id) - points(a.id))
  return {
    title: evening ? 'Le mème de la soirée' : top ? 'Le mème de la manche' : 'Souvenir de soirée',
    author: meme.author,
    template: meme.template,
    texts: meme.texts,
    votes: NAMES.flatMap(([note, name]) => (meme.tally[note] ? [`${meme.tally[note]} ${name}`] : [])).join(', '),
    points: meme.points,
    podium: evening
      ? sorted.slice(0, 3).map(({ id }) => ({
          id,
          points: points(id),
          rank: sorted.findIndex((other) => points(other.id) === points(id)) + 1,
        }))
      : [],
  }
}
