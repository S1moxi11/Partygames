import { Check, Heart } from 'lucide-react'
import { useState } from 'react'
import type { PlayerId } from '@/core/engine'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Stage } from '@/ui/layout'
import { WaitingFor } from '@/ui/people'
import type { InsightAction, InsightView } from './engine'
import { Head } from './Head'

type Props = ScreenProps<InsightView, InsightAction>

/** La personne visée tranche. Les autres lisent par-dessus son épaule. */
export function Judge(props: Props) {
  return props.view.question.format === 'portrait' ? <Favourite {...props} /> : <Verdict {...props} />
}

function Spectating({ view, players, me, host, send }: Props) {
  return (
    <div className="mt-6">
      <WaitingFor
        waiting={view.waiting}
        players={players.filter(({ id }) => view.waiting.includes(id))}
        me={me}
        host={host}
        onForce={() => send({ type: 'force' })}
        label="Réfléchit encore :"
      />
    </div>
  )
}

/** Qui a deviné juste ? Le téléphone propose, la personne visée dispose. */
function Verdict(props: Props) {
  const { view, players, now, send } = props
  const [right, setRight] = useState<PlayerId[]>(() =>
    view.bets.filter((bet) => bet.right).map(({ player }) => player),
  )
  const toggle = (id: PlayerId) => {
    const on = right.includes(id)
    play(on ? 'skip' : 'good')
    buzz('tap')
    setRight(on ? right.filter((item) => item !== id) : [...right, id])
  }
  return (
    <Stage
      footer={
        view.active && (
          <Button size="lg" onClick={() => send({ type: 'juger', right })}>
            {right.length === 0
              ? 'Personne n’a trouvé'
              : right.length === 1
                ? `Bien vu, ${findPlayer(players, right[0]).name}`
                : `${right.length} ont vu juste`}
          </Button>
        )
      }
    >
      <Head view={view} players={players} now={now} small />
      {view.active && (
        <>
          <p className="mb-1 text-center text-ink-2">Ta réponse</p>
          <p className="mb-5 rounded-3xl border border-accent/50 bg-accent/14 px-5 py-4 text-center text-xl font-bold break-words">
            {view.truth}
          </p>
          <p className="mb-2.5 text-center text-balance">Touche les réponses qui disent la même chose.</p>
        </>
      )}
      <ul className="flex flex-col gap-2">
        {view.bets.map(({ player, text }, index) => {
          const on = right.includes(player)
          const content = (
            <>
              <Avatar player={findPlayer(players, player)} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-ink-2">
                  {findPlayer(players, player).name}
                </span>
                <span className="block text-lg leading-snug font-bold break-words">{text}</span>
              </span>
            </>
          )
          const look = 'flex min-h-16 w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-left'
          return (
            <li key={player} className="animate-rise" style={{ animationDelay: `${index * 90}ms` }}>
              {view.active ? (
                <button
                  type="button"
                  aria-pressed={on}
                  className={cx(look, 'transition-colors', on ? 'bg-good/20' : 'bg-white/8')}
                  onClick={() => toggle(player)}
                >
                  {content}
                  <span
                    className={cx(
                      'grid size-9 shrink-0 place-items-center rounded-full border-2',
                      on ? 'border-good bg-good text-night' : 'border-white/25 text-transparent',
                    )}
                  >
                    <Check className="size-5" strokeWidth={3.5} />
                  </span>
                </button>
              ) : (
                <div className={cx(look, 'bg-white/8')}>{content}</div>
              )}
            </li>
          )
        })}
      </ul>
      {!view.active && <Spectating {...props} />}
    </Stage>
  )
}

/** Le modèle choisit le portrait qui lui plaît le plus, sans connaître les auteurs. */
function Favourite(props: Props) {
  const { view, players, now, send } = props
  const [choice, setChoice] = useState<number | null>(null)
  return (
    <Stage
      footer={
        view.active && (
          <Button
            size="lg"
            icon={<Heart className="fill-current" />}
            disabled={choice === null}
            onClick={() => choice !== null && send({ type: 'elire', card: choice })}
          >
            {choice === null ? 'Choisis ta préférée' : 'C’est celle-là'}
          </Button>
        )
      }
    >
      <Head view={view} players={players} now={now} small />
      <ul className="flex flex-col gap-2">
        {view.cards.map((card, index) => {
          const on = choice === index
          const look =
            'flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 px-4 py-2.5 text-left text-lg leading-snug font-bold'
          return (
            <li key={index} className="animate-rise" style={{ animationDelay: `${index * 90}ms` }}>
              {view.active ? (
                <button
                  type="button"
                  aria-pressed={on}
                  className={cx(look, on ? 'border-accent bg-accent/18' : 'border-transparent bg-white/8')}
                  onClick={() => {
                    play('tap')
                    buzz('tap')
                    setChoice(index)
                  }}
                >
                  <span className="min-w-0 flex-1 break-words">{card.text}</span>
                  <Heart className={cx('shrink-0', on ? 'fill-accent text-accent' : 'text-ink-3')} />
                </button>
              ) : (
                <div className={cx(look, 'border-transparent bg-white/8 break-words')}>{card.text}</div>
              )}
            </li>
          )
        })}
      </ul>
      {!view.active && <Spectating {...props} />}
    </Stage>
  )
}
