import type { Player } from '@/core/engine'
import { findPlayer } from '@/core/players'
import { cx } from '@/lib/cx'
import { Avatar } from '@/ui/Avatar'
import { Badge } from '@/ui/layout'
import { Timer } from '@/ui/Timer'
import { FORMATS, MOODS, type InsightView } from './engine'

interface Props {
  view: InsightView
  players: Player[]
  now(): number
  /** Resserre la question quand la réponse compte davantage. */
  small?: boolean
}

/** En-tête commun : épreuve, chrono, puis la question. */
export function Head({ view, players, now, small }: Props) {
  const { question, index, total } = view
  const format = FORMATS.find(({ id }) => id === question.format)!
  const mood = MOODS.find(({ id }) => id === question.mood)!
  const target = question.target ? findPlayer(players, question.target) : null
  return (
    <header className={small ? 'mb-4' : 'mb-5'}>
      <div className="mb-3 flex min-h-8 items-center gap-2">
        <Badge>
          {index + 1} sur {total}
        </Badge>
        <Badge className="bg-accent/25! text-ink!">{format.nom}</Badge>
        {view.endsAt === null ? (
          <Badge className="ml-auto">{mood.nom}</Badge>
        ) : (
          <Timer endsAt={view.endsAt} total={view.seconds} now={now} className="ml-1 flex-1" />
        )}
      </div>
      <div className="flex items-center gap-3.5">
        {target && <Avatar player={target} size={small ? 'md' : 'lg'} className="animate-pop" />}
        <h1
          className={cx(
            'min-w-0 flex-1 animate-rise leading-tight font-extrabold text-balance break-words',
            small || question.text.length > 52 ? 'text-2xl' : 'text-[1.75rem]',
            !target && 'text-center',
          )}
        >
          {question.text}
        </h1>
      </div>
    </header>
  )
}
