import { shuffle, type Rng } from './random'

/** Mémorise les cartes déjà sorties pour ne pas les revoir dans la soirée. */
export interface DeckMemory {
  seen(deck: string): readonly string[]
  save(deck: string, keys: string[]): void
}

export function memoryDeck(): DeckMemory {
  const store = new Map<string, string[]>()
  return {
    seen: (deck) => store.get(deck) ?? [],
    save: (deck, keys) => void store.set(deck, keys),
  }
}

/**
 * Tire `count` éléments jamais vus. Quand le paquet est épuisé, on oublie les
 * plus anciens et on remélange, sans jamais donner deux fois la même carte
 * dans un même tirage.
 */
export function drawCards<T>(
  memory: DeckMemory,
  rng: Rng,
  deck: string,
  items: readonly T[],
  count: number,
  keyOf: (item: T) => string,
): T[] {
  const wanted = Math.min(count, items.length)
  const seen = memory.seen(deck)
  const seenSet = new Set(seen)
  const fresh = shuffle(
    rng,
    items.filter((item) => !seenSet.has(keyOf(item))),
  ).slice(0, wanted)

  if (fresh.length === wanted) {
    memory.save(deck, [...seen, ...fresh.map(keyOf)])
    return fresh
  }

  // Paquet épuisé : on complète avec les cartes vues il y a le plus longtemps.
  const taken = new Set(fresh.map(keyOf))
  const rank = new Map(seen.map((key, index) => [key, index]))
  const oldest = items
    .filter((item) => !taken.has(keyOf(item)))
    .sort((a, b) => (rank.get(keyOf(a)) ?? 0) - (rank.get(keyOf(b)) ?? 0))
  const missing = wanted - fresh.length
  // On pioche dans une fenêtre un peu plus large pour garder du hasard.
  const pool = shuffle(rng, oldest.slice(0, Math.max(missing * 2, missing))).slice(0, missing)
  const result = shuffle(rng, [...fresh, ...pool])
  const itemKeys = new Set(items.map(keyOf))
  memory.save(deck, [...seen.filter((key) => !itemKeys.has(key)), ...result.map(keyOf)])
  return result
}
