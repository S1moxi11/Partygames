import type { Player, PlayerId } from '@/core/engine'
import { capital } from '@/core/french'
import { findPlayer, listNames } from '@/core/players'
import type { Format, InsightView, Quote } from './engine'

/**
 * Ce que raconte la carte souvenir. La vue finale ne garde que les scores et les
 * portraits préférés : chaque téléphone note donc au passage les révélations
 * qu'il affiche. Rien de plus ne circule, et rien n'est noté avant d'être montré.
 */
export interface Moment {
  /** Rang de la question dans la partie. */
  index: number
  question: string
  format: Format
  /** Réponse révélée. `null` : donnée à voix haute. */
  text: string | null
  /** Qui a répondu, ou qui a été désigné. */
  who: PlayerId[]
  /** Portrait : la personne décrite. */
  about: PlayerId | null
  /** Ceux qui ont vu juste. `null` quand on a deviné à voix haute. */
  found: PlayerId[] | null
  /** Personnes qui pouvaient trouver, ou voix exprimées. */
  tries: number
}

type Known = Pick<InsightView, 'index' | 'question'>

const base = ({ index, question }: Known) => ({
  index,
  question: question.text,
  format: question.format,
  about: null,
})

/** Révélations visibles à l'écran en ce moment. Vide partout ailleurs. */
export function momentsOf(view: InsightView, players: number, aloud = false): Moment[] {
  if (view.phase !== 'revele') return []
  const { question, cards, best, truth, bets, result } = view
  const common = base(view)
  switch (question.format) {
    case 'auteurs':
      return cards.flatMap(({ text, author, found }) =>
        author
          ? [{ ...common, text, who: [author], found: aloud ? null : found, tries: players - 1 }]
          : [],
      )
    case 'cible': {
      if (truth === null || !question.target) return []
      const right = bets.filter((bet) => bet.right).map(({ player }) => player)
      const found = bets.length > 0 ? right : null
      return [{ ...common, text: truth, who: [question.target], found, tries: bets.length }]
    }
    case 'portrait': {
      const card = best === null ? undefined : cards[best]
      if (!card?.author) return []
      return [
        { ...common, text: card.text, who: [card.author], about: question.target, found: null, tries: 0 },
      ]
    }
    case 'qui': {
      if (!result || result.winners.length === 0) return []
      const { winners, votes } = result
      const found = Object.keys(votes).filter((id) => winners.includes(votes[id]!))
      return [{ ...common, text: null, who: winners, found, tries: Object.keys(votes).length }]
    }
  }
}

/** 1 téléphone : la tablée a dit qui avait vu juste. */
export function toldMoment(view: InsightView, right: readonly PlayerId[], players: number): Moment[] {
  const { truth, question } = view
  if (truth === null || !question.target) return []
  return [{ ...base(view), text: truth, who: [question.target], found: [...right], tries: players - 1 }]
}

/** 1 téléphone : la tablée a montré quelqu'un du doigt, ou choisi la meilleure réponse. */
export function pointedMoment(view: InsightView, targets: readonly PlayerId[]): Moment[] {
  if (targets.length === 0) return []
  const about = view.question.format === 'portrait' ? view.question.target : null
  return [{ ...base(view), text: null, who: [...targets], about, found: null, tries: 0 }]
}

/** Les portraits de la vue finale comblent ce que ce téléphone n'a pas vu passer. */
function withQuotes(moments: readonly Moment[], quotes: readonly Quote[]): Moment[] {
  const known = new Set(moments.map(({ question, text }) => `${question}|${text}`))
  const missing = quotes
    .filter(({ question, text }) => !known.has(`${question}|${text}`))
    .map(
      ({ question, text, author, about }): Moment => ({
        index: -1,
        question,
        format: 'portrait',
        text,
        who: [author],
        about,
        found: null,
        tries: 0,
      }),
    )
  return [...missing, ...moments]
}

/** De 0 à 1. Tout le monde a trouvé, ou personne : voilà ce qu'on raconte après. */
function sparkOf({ format, text, found, tries }: Moment): number {
  if (format === 'portrait') return text === null ? 0.3 : 0.85
  if (found === null || tries === 0) return 0.4
  return Math.abs((found.length / tries) * 2 - 1)
}

/**
 * Les moments les plus parlants : un par question, des épreuves variées, puis
 * remis dans l'ordre de la partie.
 */
export function highlightsOf(moments: readonly Moment[], max = 4): Moment[] {
  const ranked = [...moments].sort((a, b) => sparkOf(b) - sparkOf(a) || a.index - b.index)
  const single = ranked.filter(
    (moment, i) => ranked.findIndex(({ question }) => question === moment.question) === i,
  )
  const share = Math.ceil(max / 2)
  const varied = single.filter(
    (moment, i) =>
      single.slice(0, i).filter(({ format }) => format === moment.format).length < share,
  )
  const rest = single.filter((moment) => !varied.includes(moment))
  return [...varied, ...rest].slice(0, max).sort((a, b) => a.index - b.index)
}

export interface Duo {
  reader: PlayerId
  read: PlayerId
  hits: number
}

/** Qui a le mieux deviné qui. Une seule fois, ça ne prouve rien. */
export function bestDuo(moments: readonly Moment[]): Duo | null {
  const pairs = new Map<string, Duo>()
  for (const { format, who, found } of moments) {
    if (format !== 'auteurs' && format !== 'cible') continue
    for (const reader of found ?? []) {
      const key = `${reader}>${who[0]}`
      const before = pairs.get(key) ?? { reader, read: who[0]!, hits: 0 }
      pairs.set(key, { ...before, hits: before.hits + 1 })
    }
  }
  const [first, second] = [...pairs.values()].sort((a, b) => b.hits - a.hits)
  if (!first || first.hits < 2 || second?.hits === first.hits) return null
  return first
}

export interface Revelation {
  question: string
  answer: string
  caption: string
  /** Visages à côté de la réponse. */
  who: PlayerId[]
}

/** Une révélation, en trois phrases. */
export function tellMoment(moment: Moment, players: readonly Player[]): Revelation {
  const { question, format, text, who, about, found, tries } = moment
  const names = (ids: readonly PlayerId[]) =>
    ids.length > 3 ? `${ids.length} personnes` : listNames(ids.map((id) => findPlayer(players, id).name))
  const verb = (ids: readonly PlayerId[]) => (ids.length > 1 ? 'ont' : 'a')
  const author = names(who)

  const caption = () => {
    if (format === 'portrait') {
      const choice = about ? `le choix de ${names([about])}` : 'la réponse préférée'
      return text === null ? capital(choice) : `Signé ${author}, ${choice}`
    }
    if (format === 'qui') {
      if (!found) return 'La tablée a tranché'
      return found.length === tries ? 'À l’unanimité' : `${found.length} voix sur ${tries}`
    }
    if (!found || tries === 0) return `Signé ${author}`
    if (found.length === 0) return `Personne n’a deviné ${author}`
    if (found.length >= tries && tries > 1) return `Tout le monde a deviné ${author}`
    return `${names(found)} ${verb(found)} deviné ${author}`
  }
  return { question, answer: text ?? author, caption: caption(), who }
}

/** Vainqueurs, et la phrase qui les annonce. */
export function headlineOf(
  { scores }: Pick<InsightView, 'scores'>,
  players: readonly Player[],
): { winners: Player[]; text: string } {
  const best = Math.max(0, ...Object.values(scores))
  const winners = players.filter(({ id }) => best > 0 && scores[id] === best)
  const text =
    winners.length > 0
      ? `${listNames(winners.map(({ name }) => name))} ${winners.length > 1 ? 'lisent' : 'lit'} dans les pensées`
      : 'Vous restez des énigmes'
  return { winners, text }
}

export interface InsightRecap {
  headline: string
  winners: PlayerId[]
  revelations: Revelation[]
  duo: string | null
  standings: { id: PlayerId; rank: number; points: number }[]
}

export function recapOf(
  view: InsightView,
  players: readonly Player[],
  noted: readonly Moment[] = [],
): InsightRecap | null {
  if (view.phase !== 'fin') return null
  const { winners, text } = headlineOf(view, players)
  const moments = withQuotes(noted, view.quotes)
  const duo = bestDuo(moments)
  const points = (id: PlayerId) => view.scores[id] ?? 0
  const sorted = [...players].sort((a, b) => points(b.id) - points(a.id))
  return {
    headline: text,
    winners: winners.map(({ id }) => id),
    revelations: highlightsOf(moments).map((moment) => tellMoment(moment, players)),
    duo:
      duo &&
      `${findPlayer(players, duo.reader).name} lit en ${findPlayer(players, duo.read).name} : ${duo.hits} réponses devinées`,
    standings: sorted.map(({ id }) => ({
      id,
      points: points(id),
      rank: sorted.findIndex((other) => points(other.id) === points(id)) + 1,
    })),
  }
}
