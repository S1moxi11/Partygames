import { RefreshCw, Send, SkipForward } from 'lucide-react'
import { useState } from 'react'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Button } from '@/ui/Button'
import { Stage, Title } from '@/ui/layout'
import { WaitingFor } from '@/ui/people'
import { useCue } from '@/ui/useCue'
import { useDeadline } from '@/ui/useDeadline'
import { BlueCard, printed, WHITE } from './cards'
import { holesOf, type CocoAction, type CocoView } from './engine'
import { Head } from './Head'

type Props = ScreenProps<CocoView, CocoAction>

export function Choose(props: Props) {
  const { view, me } = props
  useCue(view.blue, () => {
    play(me === view.master ? 'turn' : 'flip')
    if (me === view.master) buzz('turn')
  })
  if (me === null || me === view.master || view.played.length > 0) return <Wait {...props} />
  return <Hand {...props} />
}

function Hand({ view, players, now, send }: Props) {
  const holes = holesOf(view.blue)
  const [picked, setPicked] = useState<string[]>([])
  const cards = picked.filter((card) => view.hand.includes(card))
  const ready = cards.length === holes

  const toggle = (card: string) => {
    play('tap')
    buzz('tap')
    if (cards.includes(card)) setPicked(cards.filter((item) => item !== card))
    // Une carte de trop remplace la dernière choisie.
    else setPicked([...cards.slice(0, holes - 1), card])
  }
  const submit = () => {
    if (ready) send({ type: 'jouer', cards })
  }
  useDeadline(view.endsAt, now, submit)

  return (
    <Stage
      footer={
        <Button size="lg" icon={<Send />} sound="flip" disabled={!ready} onClick={submit}>
          {ready || holes === 1
            ? `Jouer ${holes > 1 ? 'ces deux cartes' : 'cette carte'}`
            : `Encore ${cards.length > 0 ? 'une carte' : 'deux cartes'}`}
        </Button>
      }
    >
      <Head view={view} players={players} now={now} />
      {/* Décalée du fondu qui borde la zone défilante. */}
      <div className="sticky top-3 z-10 mb-3">
        <BlueCard compact text={view.blue} cards={cards} />
      </div>
      <ul className="grid grid-cols-2 gap-2.5">
        {view.hand.map((card, index) => {
          const rank = cards.indexOf(card)
          return (
            <li
              key={card}
              className="flex animate-rise"
              style={{ animationDelay: `${index * 35}ms` }}
            >
              <button
                type="button"
                aria-pressed={rank >= 0}
                className={cx(
                  WHITE,
                  'relative transition-[transform,box-shadow] active:scale-96',
                  rank >= 0 && 'ring-4 ring-[#5b93ff]',
                )}
                onClick={() => toggle(card)}
              >
                {printed(card)}
                {rank >= 0 && (
                  <span className="absolute -top-2 -right-1.5 grid size-7.5 animate-pop place-items-center rounded-full border-2 border-night bg-[#2f63f0] text-base font-extrabold text-white">
                    {holes > 1 ? rank + 1 : '✓'}
                  </span>
                )}
              </button>
            </li>
          )
        })}
        {view.swappable && (
          <li className="flex">
            <button
              type="button"
              className="flex min-h-24 w-full flex-col items-center justify-center gap-1.5 rounded-[1.25rem] border-2 border-dashed border-white/25 p-3 text-center leading-tight font-semibold text-ink-2 active:scale-96"
              onClick={() => {
                play('shutter')
                send({ type: 'echanger' })
              }}
            >
              <RefreshCw className="size-5" />
              Changer toute ma main
              <span className="text-sm font-medium text-ink-3">Une fois par partie</span>
            </button>
          </li>
        )}
      </ul>
    </Stage>
  )
}

/** Le Maître lit, les autres ont joué ou regardent. */
function Wait({ view, players, me, host, now, send }: Props) {
  const master = me === view.master
  return (
    <Stage
      footer={
        view.played.length > 0 ? (
          <Button tone="ghost" onClick={() => send({ type: 'reprendre' })}>
            {view.played.length > 1 ? 'Reprendre mes cartes' : 'Reprendre ma carte'}
          </Button>
        ) : (
          view.skippable &&
          (master || host) && (
            <Button tone="ghost" icon={<SkipForward />} onClick={() => send({ type: 'passer' })}>
              Une autre carte bleue
            </Button>
          )
        )
      }
    >
      <Head view={view} players={players} now={now} />
      {master && (
        <Title sub="Lis la carte à voix haute pendant que les autres choisissent.">
          Tu es le Maître
        </Title>
      )}
      <BlueCard text={view.blue} cards={view.played} className="animate-pop" />
      <div className="mt-8">
        <WaitingFor
          waiting={view.waiting}
          players={players.filter(({ id }) => id !== view.master)}
          me={me}
          host={host}
          onForce={() => send({ type: 'force' })}
        />
      </div>
    </Stage>
  )
}
