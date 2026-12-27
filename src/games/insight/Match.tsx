import { Check, Pencil } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { PlayerId } from '@/core/engine'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Badge, Stage, Title } from '@/ui/layout'
import { WaitingFor } from '@/ui/people'
import { useDeadline } from '@/ui/useDeadline'
import type { InsightAction, InsightView } from './engine'
import { Head } from './Head'

type Props = ScreenProps<InsightView, InsightAction>

/** Relier chaque réponse à son auteur : on touche une réponse, puis un visage. */
export function Match(props: Props) {
  const { view, me, players, host, now, send } = props
  const targets = view.cards.flatMap((card, index) => (card.mine ? [] : [index]))
  const [guesses, setGuesses] = useState<Record<number, PlayerId>>(view.guesses)
  const free = (list: Record<number, PlayerId>, after = -1) =>
    targets.find((card) => card > after && !list[card]) ?? targets.find((card) => !list[card])
  const [active, setActive] = useState<number | undefined>(() => free(view.guesses))
  const complete = targets.every((card) => guesses[card])
  // Sur un petit écran, la réponse à relier peut se cacher sous les visages.
  const focus = useRef<HTMLLIElement>(null)
  useEffect(() => {
    focus.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [active])
  const submit = () => send({ type: 'associer', guesses, done: true })
  useDeadline(me && !view.done ? view.endsAt : null, now, submit)

  if (!me || view.done) {
    return (
      <Stage
        footer={
          view.done && (
            <Button
              tone="ghost"
              icon={<Pencil className="size-4.5" />}
              onClick={() => send({ type: 'associer', guesses, done: false })}
            >
              Revoir mes choix
            </Button>
          )
        }
      >
        <Head view={view} players={players} now={now} small />
        <Title sub={me ? 'Rendez-vous à la révélation.' : undefined}>
          {me ? 'C’est noté' : 'Qui a écrit quoi ?'}
        </Title>
        <WaitingFor
          waiting={view.waiting}
          players={players}
          me={me}
          host={host}
          onForce={() => send({ type: 'force' })}
        />
      </Stage>
    )
  }

  const assign = (id: PlayerId) => {
    if (active === undefined) return
    play('tap')
    buzz('tap')
    // Un visage ne sert qu'une fois : le reprendre le retire de l'autre réponse.
    const next = Object.fromEntries(Object.entries(guesses).filter(([, author]) => author !== id))
    next[active] = id
    setGuesses(next)
    setActive(free(next, active) ?? active)
    send({ type: 'associer', guesses: next, done: false })
  }
  const candidates = players.filter((player) => player.id !== me)

  return (
    <Stage
      footer={
        <>
          <div
            role="group"
            aria-label="Auteur de la réponse choisie"
            className="grid grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-1 flat:grid-cols-[repeat(var(--m),minmax(0,1fr))]"
            style={
              {
                '--n': Math.min(6, candidates.length),
                '--m': Math.min(4, candidates.length),
              } as CSSProperties
            }
          >
            {candidates.map((player) => {
              const used = Object.values(guesses).includes(player.id)
              const here = active !== undefined && guesses[active] === player.id
              return (
                <button
                  key={player.id}
                  type="button"
                  aria-pressed={here}
                  className={cx(
                    'flex min-w-0 flex-col items-center gap-1 rounded-2xl py-1.5 transition-transform active:scale-90',
                    here && 'bg-white/14',
                    used && !here && 'opacity-45',
                  )}
                  onClick={() => assign(player.id)}
                >
                  <Avatar player={player} size="sm" />
                  <span className="w-full truncate text-center text-[0.8125rem] font-semibold">
                    {player.name}
                  </span>
                </button>
              )
            })}
          </div>
          <Button
            size="lg"
            icon={complete && <Check strokeWidth={3} />}
            disabled={!complete}
            onClick={submit}
          >
            {complete ? 'Valider mes choix' : 'Relie toutes les réponses'}
          </Button>
        </>
      }
    >
      <Head view={view} players={players} now={now} small />
      <ul className="flex flex-col gap-2">
        {view.cards.map((card, index) => {
          const guess = guesses[index] ? findPlayer(players, guesses[index]) : null
          const on = active === index
          return (
            <li key={index} ref={on ? focus : undefined} className="scroll-my-10">
              <button
                type="button"
                aria-pressed={on}
                disabled={card.mine}
                style={{ '--c': guess?.color ?? 'transparent' } as CSSProperties}
                className={cx(
                  'flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-2 text-left transition-colors',
                  card.mine
                    ? 'border-dashed border-white/15 text-ink-2'
                    : on
                      ? 'border-accent bg-accent/16'
                      : 'border-transparent bg-white/8',
                )}
                onClick={() => {
                  play('tap')
                  setActive(index)
                }}
              >
                <span className="min-w-0 flex-1 text-lg leading-snug font-bold break-words">
                  {card.text}
                </span>
                {card.mine ? (
                  <Badge>Ta réponse</Badge>
                ) : guess ? (
                  <span key={guess.id} className="animate-pop">
                    <Avatar player={guess} size="sm" />
                  </span>
                ) : (
                  <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-dashed border-white/30 text-xl font-bold text-ink-3">
                    ?
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </Stage>
  )
}
