import { Hand, SkipForward } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import type { PlayerId } from '@/core/engine'
import { findPlayer, listNames } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { Badge, SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, PlayerPicker, ScoreBoard, WaitingFor } from '@/ui/people'
import { useCue } from '@/ui/useCue'
import { MOODS, type QuiPourraitAction, type QuiPourraitView } from './engine'

type Props = ScreenProps<QuiPourraitView, QuiPourraitAction>

export function Screen(props: Props) {
  const { view, mode } = props
  if (view.phase === 'fin') return <End {...props} />
  if (view.phase === 'resultat') return <Result key={view.index} {...props} />
  return mode === 'local' ? (
    <Pointing key={view.index} {...props} />
  ) : (
    <Ballot key={view.index} {...props} />
  )
}

function Question({ view, small }: { view: QuiPourraitView; small?: boolean }) {
  const mood = MOODS.find((item) => item.id === view.question.mood)
  return (
    <div className="mb-5 text-center">
      <div className="mb-3 flex justify-center gap-2">
        <Badge>
          Question {view.index + 1} sur {view.total}
        </Badge>
        <Badge className="bg-accent/25! text-ink!">{mood?.nom}</Badge>
      </div>
      <h1
        className={cx(
          'animate-rise leading-tight font-extrabold',
          small ? 'text-2xl' : 'text-[2.1rem]',
        )}
      >
        <span className="text-accent">Qui pourrait</span> {view.question.text}
      </h1>
    </div>
  )
}

/** Chacun son téléphone : un appui suffit, et on peut changer d'avis. */
function Ballot({ view, me, host, players, send }: Props) {
  return (
    <Stage>
      <Question view={view} small={players.length > 9} />
      {me ? (
        <PlayerPicker
          players={players}
          selected={view.myVote ? [view.myVote] : []}
          onPick={(target) => send({ type: 'vote', target })}
        />
      ) : null}
      {(view.myVote || !me) && (
        <div className="mt-6 animate-fade">
          <WaitingFor
            waiting={view.waiting}
            players={players}
            me={me}
            host={host}
            onForce={() => send({ type: 'force' })}
            label="On attend le vote de"
          />
        </div>
      )}
      {host && (
        <Button
          tone="ghost"
          size="sm"
          className="mt-4"
          icon={<SkipForward className="size-4.5" />}
          onClick={() => send({ type: 'suivante' })}
        >
          Passer cette question
        </Button>
      )}
    </Stage>
  )
}

/** Un seul téléphone : trois, deux, un, et tout le monde pointe du doigt. */
function Pointing({ view, players, send }: Props) {
  const [step, setStep] = useState<'lire' | 'decompte' | 'designer'>('lire')
  const [targets, setTargets] = useState<PlayerId[]>([])

  if (step === 'decompte') return <Countdown onDone={() => setStep('designer')} />

  if (step === 'designer') {
    return (
      <Stage
        footer={
          <Button
            size="lg"
            disabled={targets.length === 0}
            onClick={() => send({ type: 'designer', targets })}
          >
            {targets.length > 0
              ? listNames(targets.map((id) => findPlayer(players, id).name))
              : 'Qui a le plus de doigts ?'}
          </Button>
        }
      >
        <Question view={view} small />
        <p className="mb-4 text-center text-ink-2">
          Touche la personne la plus désignée. En cas d’égalité, touches-en plusieurs.
        </p>
        <PlayerPicker
          players={players}
          selected={targets}
          onPick={(id) =>
            setTargets(targets.includes(id) ? targets.filter((item) => item !== id) : [...targets, id])
          }
        />
      </Stage>
    )
  }

  return (
    <Stage
      center
      footer={
        <>
          <Button size="lg" icon={<Hand />} sound={null} onClick={() => setStep('decompte')}>
            Trois, deux, un…
          </Button>
          <Button
            tone="ghost"
            icon={<SkipForward className="size-4.75" />}
            onClick={() => send({ type: 'suivante' })}
          >
            Passer
          </Button>
        </>
      }
    >
      <Question view={view} />
      <p className="text-center text-lg text-ink-2">
        Lis la question à voix haute, puis lance le décompte.
      </p>
    </Stage>
  )
}

function Countdown({ onDone }: { onDone(): void }) {
  const [count, setCount] = useState(3)
  const done = useEffectEvent(onDone)
  useEffect(() => {
    play(count > 0 ? 'beep' : 'go')
    buzz(count > 0 ? 'tap' : 'turn')
    const id = setTimeout(() => (count > 0 ? setCount(count - 1) : done()), count > 0 ? 800 : 1_700)
    return () => clearTimeout(id)
  }, [count])

  return (
    <div role="timer" aria-live="assertive" className="flex flex-1 items-center justify-center text-center">
      <span
        key={count}
        className={cx('neon animate-pop leading-none', count > 0 ? 'text-[13rem]' : 'text-[4.2rem]')}
      >
        {count > 0 ? count : 'Pointez !'}
      </span>
    </div>
  )
}

/** Révélation : les barres montent, puis le portrait du gagnant tombe. */
function Result({ view, me, host, players, send }: Props) {
  const result = view.result
  const [shown, setShown] = useState(false)
  useCue(view.index, () => {
    play('reveal')
    buzz('reveal')
  })
  useEffect(() => {
    const id = setTimeout(() => {
      setShown(true)
      play('good')
    }, 1_300)
    return () => clearTimeout(id)
  }, [])
  if (!result) return null

  const last = view.index + 1 >= view.total
  const winners = result.winners.map((id) => findPlayer(players, id))
  const rows = Object.entries(result.counts).sort(([, a], [, b]) => b - a)
  const votersOf = (target: PlayerId) =>
    Object.entries(result.votes ?? {})
      .filter(([, choice]) => choice === target)
      .map(([voter]) => findPlayer(players, voter))

  return (
    <Stage
      footer={
        host ? (
          <Button size="lg" onClick={() => send({ type: 'suivante' })}>
            {last ? 'Voir le bilan' : 'Question suivante'}
          </Button>
        ) : (
          <p className="py-3 text-center text-ink-2">L’hôte passe à la suite…</p>
        )
      }
    >
      <Question view={view} small />
      <div className="mb-6 flex min-h-46 flex-col items-center justify-center gap-3">
        {shown && (
          <>
            <div className="flex flex-wrap justify-center gap-3">
              {winners.map((player) => (
                <Avatar
                  key={player.id}
                  player={player}
                  size={winners.length > 2 ? 'lg' : 'xl'}
                  className="animate-pop"
                />
              ))}
            </div>
            <p className="animate-rise text-center text-3xl leading-tight font-extrabold">
              {listNames(winners.map((player) => player.name))}
            </p>
          </>
        )}
      </div>
      <ul className="flex flex-col gap-3.5">
        {rows.map(([id, count], index) => {
          const player = findPlayer(players, id)
          const share = result.total > 0 ? count / result.total : 0
          return (
            <li key={id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate font-semibold">{player.name}</span>
                <span className="text-xl font-bold tabular-nums">{Math.round(share * 100)} %</span>
              </div>
              <div className="mt-1 h-3.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="vote-bar h-full origin-left rounded-full"
                  style={{
                    background: player.color,
                    width: `${share * 100}%`,
                    animationDelay: `${(rows.length - 1 - index) * 160}ms`,
                  }}
                />
              </div>
              {result.votes && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {votersOf(id).map((voter) => (
                    <Avatar key={voter.id} player={voter} size="xs" />
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {shown && me && view.gained[me] ? (
        <p className="mt-5 animate-rise text-center font-semibold text-good">
          Tu as voté comme la majorité : +1 en flair.
        </p>
      ) : null}
    </Stage>
  )
}

function End({ view, host, mode, players, again, exit }: Props) {
  const top = Math.max(0, ...Object.values(view.hits))
  const stars = players.filter((player) => top > 0 && view.hits[player.id] === top)
  useCue('fin', () => {
    play('win')
    buzz('good')
  })
  return (
    <>
      <Confetti />
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <Title
          sub={
            stars.length > 0
              ? `${listNames(stars.map((player) => player.name))} : ${top} désignation${top > 1 ? 's' : ''}. Voilà une réputation solide.`
              : 'Personne n’a été désigné. Quelle bande de diplomates.'
          }
        >
          Le bilan
        </Title>
        {stars.length > 0 && (
          <div className="mb-4 flex flex-wrap justify-center gap-3">
            {stars.map((player) => (
              <Avatar key={player.id} player={player} size="lg" className="animate-pop" />
            ))}
          </div>
        )}
        <SectionTitle>Réputations</SectionTitle>
        <ScoreBoard players={players} scores={view.hits} unit="fois" />
        {mode === 'online' && (
          <>
            <SectionTitle aside="voter comme la majorité">Flair</SectionTitle>
            <ScoreBoard players={players} scores={view.scores} />
          </>
        )}
      </Stage>
    </>
  )
}
