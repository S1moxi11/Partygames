import { Mic, Vote } from 'lucide-react'
import type { ReactNode } from 'react'
import type { PlayerId } from '@/core/engine'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { useKeyboard } from '@/lib/viewport'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { Card, SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, ScoreBoard, WaitingFor } from '@/ui/people'
import { Peek } from '@/ui/secret'
import { Timer } from '@/ui/Timer'
import { useCue } from '@/ui/useCue'
import { HandVote, SecretVote, VoteBars } from '@/ui/vote'
import { BigWord, GuessForm, SecretCard } from '@/ui/words'
import type { Role, UndercoverAction, UndercoverView, Winner } from './engine'

type Props = ScreenProps<UndercoverView, UndercoverAction>

const ROLES: Record<Role, { nom: string; tone: string }> = {
  civil: { nom: 'Civil', tone: 'text-good' },
  undercover: { nom: 'Undercover', tone: 'text-accent' },
  white: { nom: 'Mr. White', tone: 'text-white' },
}

const WINNERS: Record<Winner, { title: string; text: string }> = {
  civils: { title: 'Les civils gagnent', text: 'Tous les intrus ont été démasqués.' },
  undercover: { title: 'Les undercovers gagnent', text: 'Les civils n’ont rien vu venir.' },
  white: { title: 'Mr. White gagne', text: 'Sans le moindre mot. Respect.' },
  intrus: { title: 'Les intrus gagnent', text: 'Il ne reste plus assez de civils.' },
}

export function Screen(props: Props) {
  const { view } = props
  switch (view.phase) {
    case 'mots':
      return <Words {...props} />
    case 'indices':
      return <Clues key={`${view.turn}:${view.speaker}`} {...props} />
    case 'debat':
      return <Debate {...props} />
    case 'vote':
      return <Ballot key={`${view.turn}:${view.runoff ? 'bis' : ''}`} {...props} />
    case 'verdict':
      return <Verdict {...props} />
    case 'chance':
      return <LastChance {...props} />
    case 'fin':
      return <End {...props} />
  }
}

function Secret({ view }: { view: UndercoverView }) {
  if (view.mine?.white) {
    return (
      <>
        <span className="text-lg text-ink-2">Tu es</span>
        <BigWord className="mt-1">Mr. White</BigWord>
        <span className="mt-4 text-ink-2">
          Aucun mot pour toi. Écoute les autres, bluffe, et devine le leur.
        </span>
      </>
    )
  }
  return (
    <>
      <span className="text-lg text-ink-2">Ton mot secret</span>
      <BigWord className="mt-2">{view.mine?.word ?? ''}</BigWord>
    </>
  )
}

function Words({ view, me, players, host, send }: Props) {
  if (view.mine && !view.mine.seen) {
    return (
      <SecretCard game="undercover" onSeen={() => send({ type: 'vu' })}>
        <Secret view={view} />
      </SecretCard>
    )
  }
  return (
    <Stage center>
      <Title sub="La partie commence dès que chacun a vu son mot.">Chut…</Title>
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

/** Rappel du mot, seulement quand chacun a son téléphone. */
function MyWord({ view, mode }: Props) {
  if (mode === 'local' || !view.mine) return null
  return (
    <div className="mt-6 flex justify-center">
      <Peek label="Mon mot">
        <Secret view={view} />
      </Peek>
    </div>
  )
}

function Clues(props: Props) {
  const { view, me, mode, host, players, send } = props
  const speaker = findPlayer(players, view.order[view.speaker])
  const mine = me === speaker.id
  const last = view.speaker === view.order.length - 1
  useCue(`${view.turn}:${view.speaker}`, () => {
    if (mode === 'local' || mine) {
      play('turn')
      buzz('turn')
    }
  })

  return (
    <Stage
      center
      footer={
        <>
          {(mine || mode === 'local') && (
            <Button size="lg" icon={<Mic className="size-5.5" />} onClick={() => send({ type: 'suivant' })}>
              {last ? 'Indice donné, on débat' : 'Indice donné'}
            </Button>
          )}
          {!mine && mode === 'online' && host && (
            <Button tone="glass" onClick={() => send({ type: 'suivant' })}>
              Passer au suivant
            </Button>
          )}
          {host && (
            <Button
              tone="ghost"
              icon={<Vote className="size-5" />}
              onClick={() => send({ type: 'passer-au-vote' })}
            >
              Voter tout de suite
            </Button>
          )}
        </>
      }
    >
      <p className="text-center font-semibold text-ink-2">Tour {view.turn}</p>
      <div className="my-6 flex animate-pop flex-col items-center gap-4 text-center">
        <Avatar player={speaker} size="xl" />
        <h1 className="text-4xl leading-tight font-extrabold break-words">
          {mine ? 'À toi de parler' : speaker.name}
        </h1>
        <p className="max-w-[30ch] text-lg text-ink-2">
          {mine
            ? 'Un indice court, sans prononcer ton mot.'
            : mode === 'local'
              ? 'donne un indice court, sans dire son mot.'
              : 'donne son indice. Écoute bien.'}
        </p>
      </div>
      <SpeakingOrder {...props} />
      <MyWord {...props} />
    </Stage>
  )
}

function SpeakingOrder({ view, players }: Props) {
  return (
    <ol aria-label="Ordre de parole" className="flex flex-wrap justify-center gap-2">
      {view.order.map((id, index) => (
        <li
          key={id}
          aria-current={index === view.speaker ? 'step' : undefined}
          className={cx(
            'flex min-h-10 items-center gap-2 rounded-full py-1 pr-3 pl-1 text-base font-semibold transition-opacity',
            index === view.speaker ? 'bg-accent/25 ring-1 ring-accent' : 'bg-white/7',
            index < view.speaker && 'opacity-45',
          )}
        >
          <Avatar player={findPlayer(players, id)} size="xs" />
          {findPlayer(players, id).name}
        </li>
      ))}
    </ol>
  )
}

function Debate(props: Props) {
  const { view, host, now, send, players } = props
  return (
    <Stage
      center
      footer={
        host && (
          <Button size="lg" icon={<Vote />} onClick={() => send({ type: 'passer-au-vote' })}>
            Passer au vote
          </Button>
        )
      }
    >
      <Title sub="Qui a donné un indice bizarre ? Qui en sait trop peu ?">Débattez</Title>
      <Timer
        endsAt={view.endsAt}
        total={view.debate}
        now={now}
        shape="ring"
        className="mx-auto size-52 text-3xl low:size-36 low:text-xl"
      />
      <div className="mt-8 flex flex-wrap justify-center gap-2 low:mt-5">
        {view.seats
          .filter((seat) => seat.alive)
          .map((seat) => (
            <Avatar key={seat.id} player={findPlayer(players, seat.id)} />
          ))}
      </div>
      <MyWord {...props} />
    </Stage>
  )
}

function Ballot(props: Props) {
  const { view, me, mode, host, players, send } = props
  const standing = view.seats.filter((seat) => seat.alive).map((seat) => seat.id)
  const open = view.runoff ?? standing
  const candidates = players.filter((player) => open.includes(player.id))
  const title = view.runoff ? 'Égalité, on revote' : 'Qui est l’intrus ?'

  if (mode === 'local' && !view.secretVote) {
    return (
      <HandVote
        title="On vote"
        sub="À trois, pointez tous quelqu’un du doigt. Qui a le plus de voix ?"
        candidates={candidates}
        noneLabel="Égalité, personne ne sort"
        confirmLabel={([player]) => `${player?.name ?? ''} sort du jeu`}
        onConfirm={([target = null]) => send({ type: 'eliminer', target })}
      />
    )
  }
  return (
    <SecretVote
      title={title}
      sub={view.runoff ? 'Départage les ex æquo.' : undefined}
      mode={mode}
      players={players.filter((player) => standing.includes(player.id))}
      candidates={candidates}
      me={me}
      canVote={view.mine?.alive ?? false}
      myVote={view.myVote}
      waiting={view.waiting}
      host={host}
      onVote={(target) => send({ type: 'vote', target })}
      onForce={() => send({ type: 'force' })}
    >
      <MyWord {...props} />
    </SecretVote>
  )
}

function Continue({ host, onClick, children }: { host: boolean; onClick(): void; children: ReactNode }) {
  if (!host) return <p className="py-3 text-center text-ink-2">L’hôte fait avancer la partie…</p>
  return (
    <Button size="lg" onClick={onClick}>
      {children}
    </Button>
  )
}

function Verdict({ view, host, players, send }: Props) {
  const { out = null, counts = {} } = view.verdict ?? {}
  const seat = view.seats.find((item) => item.id === out)
  const role = seat?.role ? ROLES[seat.role] : null
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  useCue('verdict', () => {
    play(out ? 'reveal' : 'skip')
    buzz('reveal')
  })

  return (
    <Stage
      center
      footer={
        <Continue host={host} onClick={() => send({ type: 'continuer' })}>
          Continuer
        </Continue>
      }
    >
      {seat && role ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <Avatar player={findPlayer(players, out)} size="xl" className="animate-pop" />
          <h1 className="text-3xl font-extrabold">{findPlayer(players, out).name} sort du jeu</h1>
          <p className="text-lg text-ink-2">Son rôle :</p>
          <p
            className={cx('animate-pop text-[2.75rem] leading-none font-extrabold', role.tone)}
            style={{ animationDelay: '0.9s' }}
          >
            {role.nom}
          </p>
        </div>
      ) : (
        <Title sub="Personne ne sort. Un nouveau tour d’indices commence.">Égalité</Title>
      )}
      {total > 0 && (
        <Card className="mt-8">
          <VoteBars counts={counts} players={players} total={total} />
        </Card>
      )}
    </Stage>
  )
}

function LastChance({ view, me, mode, host, players, send }: Props) {
  const out = findPlayer(players, view.verdict?.out)
  const mine = mode === 'local' || me === out.id
  const typing = useKeyboard()
  const { guess } = view
  useCue(guess ? `reponse:${guess.correct}` : 'attente', () => {
    if (guess) play(guess.correct ? 'good' : 'bad')
  })

  if (guess) {
    return (
      <Stage
        center
        footer={
          <>
            <Continue host={host} onClick={() => send({ type: 'continuer' })}>
              Continuer
            </Continue>
            {host && !guess.correct && (
              <Button tone="ghost" onClick={() => send({ type: 'accepter' })}>
                C’était pourtant ça, on accepte
              </Button>
            )}
          </>
        }
      >
        <p className="text-center text-lg text-ink-2">{out.name} propose</p>
        <BigWord className="my-4 text-center">{guess.text}</BigWord>
        <p
          className={cx(
            'animate-pop text-center text-3xl font-extrabold',
            guess.correct ? 'text-good' : 'text-bad',
          )}
        >
          {guess.correct ? 'Exact !' : 'Raté.'}
        </p>
      </Stage>
    )
  }

  return (
    <Stage
      center
      footer={
        host &&
        !typing && (
          <Button tone="ghost" onClick={() => send({ type: 'force' })}>
            Pas de réponse, on continue
          </Button>
        )
      }
    >
      <div className="mb-6 flex flex-col items-center gap-4 text-center">
        <Avatar player={out} size="lg" />
        <Title
          sub={
            mine
              ? 'Quel était le mot des civils ? Une seule réponse, et tu peux tout rafler.'
              : `${out.name} cherche le mot des civils. Silence total.`
          }
        >
          Dernière chance
        </Title>
      </div>
      {mine && (
        <GuessForm
          placeholder="Le mot des civils"
          maxLength={40}
          submit="Tenter ma chance"
          onSubmit={(text) => send({ type: 'deviner', text })}
        />
      )}
    </Stage>
  )
}

function End({ view, host, players, again, exit }: Props) {
  const outcome = WINNERS[view.winner ?? 'civils']
  const wordOf = (id: PlayerId) => view.seats.find((seat) => seat.id === id)
  useCue('fin', () => {
    play('win')
    buzz('good')
  })
  return (
    <>
      <Confetti />
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <Title sub={outcome.text}>{outcome.title}</Title>
        {view.words && (
          <div className="grid grid-cols-2 gap-2.5 text-center">
            <Card className="min-w-0 px-2">
              <div className="mb-1 font-semibold text-good">Civils</div>
              <div className="text-xl font-extrabold break-words">{view.words.civil}</div>
            </Card>
            <Card className="min-w-0 px-2">
              <div className="mb-1 font-semibold text-accent">Undercover</div>
              <div className="text-xl font-extrabold break-words">{view.words.undercover}</div>
            </Card>
          </div>
        )}
        <SectionTitle>Qui était qui</SectionTitle>
        <ul className="flex flex-col gap-2">
          {players.map((player) => {
            const role = wordOf(player.id)?.role
            return (
              <li
                key={player.id}
                className="flex min-h-13 items-center gap-3 rounded-2xl bg-white/7 px-3"
              >
                <Avatar player={player} size="sm" dim={!wordOf(player.id)?.alive} />
                <span className="min-w-0 flex-1 truncate font-semibold">{player.name}</span>
                {role && <span className={cx('font-bold', ROLES[role].tone)}>{ROLES[role].nom}</span>}
              </li>
            )
          })}
        </ul>
        <SectionTitle>Scores</SectionTitle>
        <ScoreBoard players={players} scores={view.scores} gained={view.gained} />
      </Stage>
    </>
  )
}
