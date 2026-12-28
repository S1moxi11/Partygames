import { Eye, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import type { PlayerId } from '@/core/engine'
import { findPlayer, listNames } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Button } from '@/ui/Button'
import { Stage } from '@/ui/layout'
import { PlayerPicker } from '@/ui/people'
import { useCue } from '@/ui/useCue'
import { SkipQuestion } from './Answer'
import { POINTS, type InsightAction, type InsightView } from './engine'
import { Head } from './Head'
import { keepMoments } from './journal'
import { pointedMoment, toldMoment } from './souvenir'

type Props = ScreenProps<InsightView, InsightAction>

function usePicked(multiple: boolean) {
  const [picked, setPicked] = useState<PlayerId[]>([])
  const toggle = (id: PlayerId) => {
    if (picked.includes(id)) setPicked(picked.filter((item) => item !== id))
    else setPicked(multiple ? [...picked, id] : [id])
  }
  return { picked, toggle }
}

/** Un seul téléphone, posé au milieu : on parle, l'écran note. */
export function Table(props: Props) {
  const { phase, question } = props.view
  if (phase === 'devine') return <Aloud {...props} />
  if (phase === 'juge') return <Told {...props} />
  return question.format === 'portrait' ? <Muse {...props} /> : <Pointing {...props} />
}

/** La réponse est écrite, la tablée parie à voix haute. */
function Aloud({ view, players, now, send }: Props) {
  const target = findPlayer(players, view.question.target)
  return (
    <Stage
      footer={
        <Button size="lg" icon={<Eye />} sound="flip" onClick={() => send({ type: 'suite' })}>
          Révéler la réponse
        </Button>
      }
    >
      <Head view={view} players={players} now={now} />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
        <MessageCircle className="size-13 text-accent" />
        <p className="max-w-[26ch] text-xl font-semibold text-balance">
          {target.name} a répondu en secret. Chacun annonce son pari à voix haute.
        </p>
      </div>
    </Stage>
  )
}

function Told({ view, match, players, now, send }: Props) {
  const { picked, toggle } = usePicked(true)
  const { target } = view.question
  const others = players.filter(({ id }) => id !== target)
  useCue('verite', () => {
    play('reveal')
    buzz('reveal')
  })
  return (
    <Stage
      footer={
        <Button
          size="lg"
          onClick={() => {
            keepMoments(match, toldMoment(view, picked, players.length))
            send({ type: 'juger', right: picked })
          }}
        >
          {picked.length > 0
            ? `${POINTS.cible} points pour ${listNames(picked.map((id) => findPlayer(players, id).name))}`
            : 'Personne n’a trouvé'}
        </Button>
      }
    >
      <Head view={view} players={players} now={now} small />
      <p className="mb-5 animate-pop rounded-3xl border border-accent/60 bg-accent/18 px-5 py-5 text-center text-2xl leading-tight font-extrabold break-words">
        {view.truth}
      </p>
      <p className="mb-3 text-center font-semibold">Qui a vu juste ?</p>
      <PlayerPicker players={others} selected={picked} onPick={toggle} />
    </Stage>
  )
}

/** On répond à voix haute, la personne visée choisit. */
function Muse({ view, match, players, now, send }: Props) {
  const { picked, toggle } = usePicked(false)
  const target = findPlayer(players, view.question.target)
  return (
    <Stage
      footer={
        <>
          <Button
            size="lg"
            disabled={picked.length === 0}
            onClick={() => {
              keepMoments(match, pointedMoment(view, picked))
              send({ type: 'designer', targets: picked })
            }}
          >
            {picked.length > 0
              ? `${POINTS.portrait} points pour ${findPlayer(players, picked[0]).name}`
              : 'À qui la meilleure réponse ?'}
          </Button>
          <SkipQuestion send={send} />
        </>
      }
    >
      <Head view={view} players={players} now={now} />
      <p className="mb-4 text-center text-balance text-ink-2">
        Chacun répond à voix haute. {target.name} choisit la réponse qui vise le plus juste.
      </p>
      <PlayerPicker
        players={players.filter(({ id }) => id !== target.id)}
        selected={picked}
        onPick={toggle}
      />
    </Stage>
  )
}

/** Trois, deux, un : tout le monde montre quelqu'un du doigt. */
function Pointing({ view, match, players, now, send }: Props) {
  const { picked, toggle } = usePicked(true)
  return (
    <Stage
      footer={
        <>
          <Button
            size="lg"
            disabled={picked.length === 0}
            onClick={() => {
              keepMoments(match, pointedMoment(view, picked))
              send({ type: 'designer', targets: picked })
            }}
          >
            {picked.length > 0
              ? `C’est ${listNames(picked.map((id) => findPlayer(players, id).name))}`
              : 'Qui a le plus de doigts ?'}
          </Button>
          <SkipQuestion send={send} />
        </>
      }
    >
      <Head view={view} players={players} now={now} />
      <p className="mb-4 text-center text-balance text-ink-2">
        À trois, tout le monde pointe quelqu’un du doigt. La personne désignée se défend.
      </p>
      <PlayerPicker players={players} selected={picked} onPick={toggle} />
    </Stage>
  )
}
