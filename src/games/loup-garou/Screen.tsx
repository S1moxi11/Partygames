import { Sunrise, Vote } from 'lucide-react'
import { useEffect, useState } from 'react'
import { findPlayer, listNames } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { Badge, Card, SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, ScoreBoard, WaitingFor } from '@/ui/people'
import { Timer } from '@/ui/Timer'
import { useCue } from '@/ui/useCue'
import { HandVote, SecretVote } from '@/ui/vote'
import { SecretCard } from '@/ui/words'
import type { LoupGarouAction, LoupGarouView, Role } from './engine'
import { Night, RoleFace } from './Night'
import { ROLES, VICTORIES } from './roles'

type Props = ScreenProps<LoupGarouView, LoupGarouAction>

export function Screen(props: Props) {
  switch (props.view.phase) {
    case 'nuit':
      return <Night {...props} />
    case 'aube':
      return <Dawn {...props} />
    case 'debat':
      return <Debate {...props} />
    case 'vote':
      return <Ballot {...props} />
    case 'fin':
      return <End {...props} />
  }
}

/** Tout le monde retourne une carte, pour ne pas trahir l'insomniaque. */
function Dawn({ view, me, players, host, send }: Props) {
  const { dawn } = view
  if (!dawn || dawn.awake) {
    return (
      <Stage center>
        <div className="mb-4 text-center text-7xl">🌅</div>
        <Title sub="Le débat commence quand tout le monde a les yeux ouverts.">Le jour se lève</Title>
        <WaitingFor
          waiting={view.waiting}
          players={players}
          me={me}
          host={host}
          onForce={() => send({ type: 'force' })}
          label="Encore au lit :"
        />
      </Stage>
    )
  }
  return (
    <SecretCard
      game="loup-garou"
      hint="Touche la carte pour te réveiller"
      confirm="Je me lève"
      onSeen={() => send({ type: 'reveille' })}
    >
      {dawn.role ? (
        <RoleFace role={dawn.role}>
          {dawn.role === 'insomniaque'
            ? 'Ta carte n’a pas bougé de la nuit.'
            : 'Quelqu’un a échangé ta carte ! Voilà ton nouveau rôle.'}
        </RoleFace>
      ) : (
        <>
          <Sunrise className="size-18 text-warn" />
          <span className="mt-5 text-xl leading-snug font-semibold">{dawn.text}</span>
        </>
      )}
    </SecretCard>
  )
}

/** Composition du paquet : une information publique, utile au débat. */
function Deck({ deck }: { deck: Role[] }) {
  const roles = [...new Set(deck)]
  return (
    <ul aria-label="Cartes en jeu" className="flex flex-wrap justify-center gap-2">
      {roles.map((role) => {
        const count = deck.filter((item) => item === role).length
        return (
          <li key={role}>
            <Badge className="h-9! gap-1.5! text-[0.9375rem]!">
              <span className="text-lg">{ROLES[role].emoji}</span>
              {ROLES[role].nom}
              {count > 1 && <strong className="text-ink">×{count}</strong>}
            </Badge>
          </li>
        )
      })}
    </ul>
  )
}

function Debate({ view, host, now, send }: Props) {
  const [hint, setHint] = useState(0)
  useCue('debat', () => play('turn'))
  useEffect(() => {
    const id = setInterval(() => setHint((index) => index + 1), 22_000)
    return () => clearInterval(id)
  }, [])
  return (
    <Stage
      center
      footer={
        host && (
          <Button size="lg" icon={<Vote />} onClick={() => send({ type: 'voter-maintenant' })}>
            Voter maintenant
          </Button>
        )
      }
    >
      <Title sub="Il n’y aura qu’un seul vote. Parlez, mentez, écoutez.">Le débat</Title>
      <Timer
        endsAt={view.endsAt}
        total={view.minutes * 60}
        now={now}
        shape="ring"
        className="mx-auto size-52 text-3xl low:size-36 low:text-xl"
      />
      <p
        key={hint}
        className="mx-auto my-7 flex min-h-16 max-w-[30ch] animate-rise items-center text-center text-xl leading-snug font-semibold low:my-3"
      >
        {view.hints[hint % Math.max(1, view.hints.length)]}
      </p>
      <Deck deck={view.deck} />
    </Stage>
  )
}

function Ballot({ view, me, mode, host, players, send }: Props) {
  useCue('vote', () => {
    play('turn')
    buzz('turn')
  })
  if (mode === 'local' && !view.secretVote) {
    return (
      <HandVote
        title="Qui meurt ?"
        sub="À trois, pointez tous quelqu’un. En cas d’égalité, touchez toutes les personnes en tête."
        candidates={players}
        multiple
        noneLabel="Une voix chacun, personne ne meurt"
        confirmLabel={(names) => `Éliminer ${listNames(names.map((player) => player.name))}`}
        onConfirm={(targets) => send({ type: 'condamner', targets })}
      />
    )
  }
  return (
    <SecretVote
      title="Qui meurt ?"
      sub="Un seul vote pour toute la partie."
      mode={mode}
      players={players}
      candidates={players}
      me={me}
      canVote={me !== null}
      myVote={view.myVote}
      waiting={view.waiting}
      host={host}
      onVote={(target) => send({ type: 'vote', target })}
      onForce={() => send({ type: 'force' })}
    />
  )
}

function End({ view, host, players, again, exit }: Props) {
  const { result } = view
  useCue('fin', () => {
    play(result?.camps.includes('loups') ? 'howl' : 'win')
    buzz('reveal')
  })
  if (!result) return null

  const nameOf = (id: string) => findPlayer(players, id).name
  const dead = result.seats.filter((seat) => seat.dead)
  const [first, second] = result.camps
  const title = !first
    ? 'Personne ne gagne'
    : second
      ? 'Le tanneur et le village gagnent'
      : VICTORIES[first]

  return (
    <>
      {result.winners.length > 0 && <Confetti />}
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <Title sub={result.epilogue}>{title}</Title>
        <div className="mb-2 flex flex-col items-center gap-3">
          {dead.length > 0 ? (
            <>
              <div className="flex flex-wrap justify-center gap-3">
                {dead.map((seat) => (
                  <Avatar
                    key={seat.id}
                    player={findPlayer(players, seat.id)}
                    size="lg"
                    className="animate-pop"
                  />
                ))}
              </div>
              <p className="text-center text-lg font-semibold">
                Le village a éliminé {listNames(dead.map((seat) => nameOf(seat.id)))}
              </p>
            </>
          ) : (
            <p className="text-lg font-semibold">Personne n’a été éliminé</p>
          )}
        </div>

        <SectionTitle>Les cartes</SectionTitle>
        <ul className="flex flex-col gap-2">
          {result.seats.map((seat) => (
            <li
              key={seat.id}
              className={cx(
                'flex min-h-14 items-center gap-3 rounded-2xl px-3',
                result.winners.includes(seat.id) ? 'bg-good/14' : 'bg-white/7',
              )}
            >
              <Avatar player={findPlayer(players, seat.id)} size="sm" dim={seat.dead} />
              <span className="min-w-0 flex-1 py-1.5">
                <span className="block truncate font-semibold">{nameOf(seat.id)}</span>
                {(seat.first !== seat.last || seat.votes > 0) && (
                  <span className="block text-sm leading-snug text-ink-3">
                    {[
                      seat.first !== seat.last && `au départ ${ROLES[seat.first].nom}`,
                      seat.votes > 0 && `${seat.votes} voix`,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                )}
              </span>
              <span className={cx('flex items-center gap-1.5 font-bold', ROLES[seat.last].tone)}>
                <span className="text-2xl">{ROLES[seat.last].emoji}</span>
                {ROLES[seat.last].nom}
              </span>
            </li>
          ))}
        </ul>
        <Card className="mt-3 flex items-center gap-3 py-3!">
          <span className="flex-1 font-semibold text-ink-2">Au centre</span>
          {result.center.map((role, index) => (
            <span key={index} role="img" aria-label={ROLES[role].nom} className="text-3xl">
              {ROLES[role].emoji}
            </span>
          ))}
        </Card>
        {result.thief && (
          <p className="mt-3 px-2 text-center text-ink-2">
            Pendant la nuit, {nameOf(result.thief.id)} a volé la carte de {nameOf(result.thief.target)}.
          </p>
        )}
        <SectionTitle>Scores</SectionTitle>
        <ScoreBoard players={players} scores={view.scores} gained={view.gained} />
      </Stage>
    </>
  )
}
