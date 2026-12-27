import { Check, ChevronRight, Heart, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { PlayerId } from '@/core/engine'
import { findPlayer, listNames } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar, PlayerTag } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { SectionTitle, Stage } from '@/ui/layout'
import { useCue } from '@/ui/useCue'
import { VoteBars } from '@/ui/vote'
import { POINTS, type InsightAction, type InsightView } from './engine'
import { Head } from './Head'

type Props = ScreenProps<InsightView, InsightAction>

/** Les masques tombent : c'est le moment du débat. L'hôte garde la main sur le rythme. */
export function Reveal(props: Props) {
  switch (props.view.question.format) {
    case 'auteurs':
      return <Authors {...props} />
    case 'cible':
      return <Truth {...props} />
    case 'portrait':
      return <Portrait {...props} />
    case 'qui':
      return <Chosen {...props} />
  }
}

function Next({ view, host, send, label }: Props & { label?: string }) {
  if (!host) return <p className="py-3 text-center text-ink-2">Débattez, l’hôte enchaîne…</p>
  const last = view.index === view.total - 1
  return (
    <Button size="lg" icon={<ChevronRight />} onClick={() => send({ type: 'suite' })}>
      {label ?? (last ? 'Voir le bilan' : 'Question suivante')}
    </Button>
  )
}

/** « + 2 pour Léa et Tom » */
function Gains({ view, players }: Pick<Props, 'view' | 'players'>) {
  const rows = Object.entries(view.gained).filter(([, points]) => points > 0)
  if (rows.length === 0) return null
  return (
    <ul className="mt-5 flex animate-fade flex-wrap justify-center gap-2">
      {rows.map(([id, points]) => (
        <li key={id} className="flex h-10 items-center gap-2 rounded-full bg-good/16 pr-3.5 pl-1.5">
          <PlayerTag player={findPlayer(players, id)} />
          <strong className="text-good">+{points}</strong>
        </li>
      ))}
    </ul>
  )
}

function Faces({ ids, players }: { ids: readonly PlayerId[]; players: Props['players'] }) {
  return (
    <span className="flex pl-1.5">
      {ids.map((id) => (
        <Avatar key={id} player={findPlayer(players, id)} size="xs" className="-ml-1.5" />
      ))}
    </span>
  )
}

/** « Qui a écrit ça ? » : un auteur sort du bois à chaque appui. */
function Authors(props: Props) {
  const { view, me, mode, players, now } = props
  const { cards, shown } = view
  const all = shown === cards.length
  const latest = useRef<HTMLLIElement>(null)
  useCue(`${view.index}:${shown}`, () => {
    if (shown === 0) return
    const card = cards[shown - 1]!
    const good = me !== null && card.found.includes(me)
    play(good ? 'good' : 'reveal')
    buzz(good ? 'good' : 'reveal')
  })
  useEffect(() => {
    latest.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [shown])

  return (
    <Stage
      footer={
        <Next
          {...props}
          label={all ? undefined : shown === 0 ? 'Révéler le premier auteur' : 'Révéler le suivant'}
        />
      }
    >
      <Head view={view} players={players} now={now} small />
      <ul className="flex flex-col gap-2.5">
        {cards.map((card, index) => {
          const author = card.author ? findPlayer(players, card.author) : null
          const missed = author && me && !card.mine && !card.found.includes(me)
          return (
            <li
              key={index}
              ref={index === shown - 1 || (shown === 0 && index === 0) ? latest : undefined}
              className={cx(
                'rounded-3xl px-4 py-3 transition-colors duration-500',
                author ? 'bg-accent/16' : index === shown ? 'bg-white/14' : 'bg-white/6',
              )}
            >
              <p className={cx('text-lg leading-snug font-bold break-words', !author && index !== shown && 'text-ink-2')}>
                {card.text}
              </p>
              {author && (
                <div className="mt-2.5 flex animate-pop items-center gap-3">
                  <Avatar player={author} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xl leading-tight font-extrabold">
                      {author.name}
                    </span>
                    {mode === 'online' && (
                      <span className="mt-1 flex items-center gap-1.5 text-[0.9375rem] text-ink-2">
                        {card.found.length > 0 ? 'Bien vu' : 'Personne n’a trouvé'}
                        <Faces ids={card.found} players={players} />
                      </span>
                    )}
                  </span>
                  {missed && <X className="shrink-0 text-bad" aria-label="Raté" />}
                  {me && card.found.includes(me) && (
                    <Check className="shrink-0 text-good" strokeWidth={3.5} aria-label="Trouvé" />
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {all && <Gains view={view} players={players} />}
    </Stage>
  )
}

/** « Devine sa réponse » : la vérité, puis les paris. */
function Truth(props: Props) {
  const { view, players, me, now } = props
  const won = view.bets.some(({ player, right }) => right && player === me)
  useCue(view.index, () => {
    play(won ? 'good' : 'reveal')
    buzz(won ? 'good' : 'reveal')
  })
  return (
    <Stage footer={<Next {...props} />}>
      <Head view={view} players={players} now={now} small />
      <p className="mb-5 animate-pop rounded-3xl border border-accent/60 bg-accent/18 px-5 py-5 text-center text-2xl leading-tight font-extrabold break-words">
        {view.truth}
      </p>
      <ul className="flex flex-col gap-2">
        {view.bets.map(({ player, text, right }, index) => (
          <li
            key={player}
            className={cx(
              'flex min-h-15 animate-rise items-center gap-3 rounded-2xl px-3.5 py-2',
              right ? 'bg-good/18' : 'bg-white/6',
            )}
            style={{ animationDelay: `${300 + index * 90}ms` }}
          >
            <Avatar player={findPlayer(players, player)} size="sm" />
            <span className={cx('min-w-0 flex-1 text-lg leading-snug font-bold break-words', !right && 'text-ink-2')}>
              {text}
            </span>
            {right ? (
              <Check className="shrink-0 text-good" strokeWidth={3.5} aria-label="Juste" />
            ) : (
              <X className="shrink-0 text-ink-3" aria-label="Faux" />
            )}
          </li>
        ))}
      </ul>
      <Gains view={view} players={players} />
    </Stage>
  )
}

/** « Le portrait » : les signatures apparaissent, la préférée en tête. */
function Portrait(props: Props) {
  const { view, players, now, me } = props
  const order = view.cards
    .map((card, index) => ({ ...card, index }))
    .sort((a, b) => Number(b.index === view.best) - Number(a.index === view.best))
  const mine = view.best !== null && view.cards[view.best]?.author === me
  useCue(view.index, () => {
    play(mine ? 'good' : 'reveal')
    buzz(mine ? 'good' : 'reveal')
  })
  return (
    <Stage footer={<Next {...props} />}>
      <Head view={view} players={players} now={now} small />
      <ul className="flex flex-col gap-2.5">
        {order.map(({ text, author, index }, position) => {
          const best = index === view.best
          return (
            <li
              key={index}
              className={cx(
                'flex animate-rise items-center gap-3 rounded-3xl px-4 py-3',
                best ? 'border border-accent/60 bg-accent/20' : 'bg-white/7',
              )}
              style={{ animationDelay: `${position * 110}ms` }}
            >
              <Avatar player={findPlayer(players, author)} size={best ? 'md' : 'sm'} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[0.9375rem] text-ink-2">
                  <span className="truncate">{findPlayer(players, author).name}</span>
                  {best && (
                    <span className="flex items-center gap-1 font-bold text-accent">
                      <Heart size={15} className="fill-current" /> +{POINTS.portrait}
                    </span>
                  )}
                </span>
                <span className={cx('block leading-snug font-bold break-words', best ? 'text-xl' : 'text-lg')}>
                  {text}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </Stage>
  )
}

/** « Qui d'entre nous ? » : le résultat, et qui a voté quoi. */
function Chosen(props: Props) {
  const { view, players, me, now } = props
  const { counts, votes, winners } = view.result!
  const total = Object.keys(votes).length
  const chosen = me !== null && winners.includes(me)
  useCue(view.index, () => {
    play(chosen ? 'howl' : 'reveal')
    buzz(chosen ? 'boom' : 'reveal')
  })
  return (
    <Stage footer={<Next {...props} />}>
      <Head view={view} players={players} now={now} small />
      <div className="mb-5 flex flex-col items-center gap-3 text-center">
        <div className="flex gap-3">
          {winners.map((id) => (
            <Avatar key={id} player={findPlayer(players, id)} size="lg" className="animate-pop" />
          ))}
        </div>
        <p className="neon text-3xl leading-tight text-balance">
          {listNames(winners.map((id) => findPlayer(players, id).name))}
        </p>
        <p className="text-ink-2">
          {winners.length > 1 ? 'Ex æquo. Expliquez-vous.' : 'À toi de te défendre.'}
        </p>
      </div>
      <VoteBars counts={counts} players={players} total={total} />
      <SectionTitle>Qui a dit quoi</SectionTitle>
      <ul className="flex flex-col gap-1.5">
        {Object.entries(votes).map(([voter, target]) => (
          <li key={voter} className="flex min-h-11 items-center gap-2 rounded-2xl bg-white/6 px-3">
            <span className="min-w-0 flex-1">
              <PlayerTag player={findPlayer(players, voter)} />
            </span>
            <ChevronRight size={18} className="shrink-0 text-ink-3" />
            <span className="flex min-w-0 flex-1 justify-end">
              <PlayerTag player={findPlayer(players, target)} />
            </span>
          </li>
        ))}
      </ul>
      <Gains view={view} players={players} />
    </Stage>
  )
}
