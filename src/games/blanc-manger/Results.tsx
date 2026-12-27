import { ChevronRight, Dices } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Player, PlayerId } from '@/core/engine'
import { findPlayer, listNames } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, ScoreBoard } from '@/ui/people'
import { Podium, PODIUM_MS } from '@/ui/Podium'
import { useCue } from '@/ui/useCue'
import { BlueCard, Texts, WHITE } from './cards'
import type { CocoAction, CocoView } from './engine'

type Props = ScreenProps<CocoView, CocoAction>

/** Signature d'une réponse. Le Hasard signe aussi. */
function Signature({ author, players }: { author: PlayerId | null; players: Player[] }) {
  if (author === null) {
    return (
      <span className="flex items-center gap-2 font-semibold">
        <span className="grid size-7 place-items-center rounded-full bg-white/15">
          <Dices className="size-4.25" />
        </span>
        Le Hasard
      </span>
    )
  }
  const player = findPlayer(players, author)
  return (
    <span className="flex min-w-0 items-center gap-2 font-semibold">
      <Avatar player={player} size="xs" />
      <span className="truncate">{player.name}</span>
    </span>
  )
}

/** Fin de manche : la phrase primée et son auteur. */
export function Verdict({ view, players, me, host, send }: Props) {
  const crowned = view.answers[view.winner!]!
  const author = crowned.author ? findPlayer(players, crowned.author) : null
  const next = findPlayer(players, view.next)
  const rest = view.answers.filter((_, i) => i !== view.winner)
  const mine = me !== null && me === view.next
  useCue('verdict', () => {
    play(author ? 'win' : 'thunder')
    buzz(author ? 'good' : 'bad')
  })
  return (
    <>
      {author && <Confetti />}
      <Stage
        footer={
          host || mine ? (
            <Button size="lg" icon={<ChevronRight />} onClick={() => send({ type: 'suite' })}>
              {view.over ? 'Voir le podium' : mine ? 'Lancer ma manche' : 'Manche suivante'}
            </Button>
          ) : (
            <p className="py-3 text-center text-ink-2">
              {view.over ? 'Le podium arrive…' : `${next.name} lance la manche suivante…`}
            </p>
          )
        }
      >
        <div className="mb-3 flex justify-center pt-1">
          {author ? (
            <Avatar player={author} size="lg" className="animate-pop" />
          ) : (
            <span className="grid size-20 animate-pop place-items-center rounded-full bg-white/12">
              <Dices className="size-11" />
            </span>
          )}
        </div>
        <Title sub={author ? undefined : 'Une carte piochée les yeux fermés vous bat tous. Méditez.'}>
          {author ? `Point pour ${author.name}` : 'Le Hasard gagne'}
        </Title>
        <BlueCard text={view.blue} cards={crowned.cards ?? []} className="animate-pop" />
        {rest.length > 0 && (
          <>
            <SectionTitle>{rest.length > 1 ? 'Les autres réponses' : 'L’autre réponse'}</SectionTitle>
            <ul className="grid grid-cols-2 gap-x-2.5 gap-y-4">
              {rest.map((answer, i) => (
                <li key={i} className="flex min-w-0 flex-col gap-2">
                  <span className={`${WHITE} flex-1 justify-start!`}>
                    <Texts cards={answer.cards ?? []} />
                  </span>
                  <Signature author={answer.author ?? null} players={players} />
                </li>
              ))}
            </ul>
          </>
        )}
        <SectionTitle aside={`Victoire à ${view.goal} points`}>Scores</SectionTitle>
        <ScoreBoard
          players={players}
          scores={view.points}
          gained={author ? { [author.id]: 1 } : {}}
        />
      </Stage>
    </>
  )
}

/** Fin de partie : le podium, puis les phrases primées. */
export function End({ view, players, host, again, exit }: Props) {
  const [shown, setShown] = useState(false)
  const [all, setAll] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setShown(true), PODIUM_MS)
    return () => clearTimeout(id)
  }, [])
  const best = Math.max(...Object.values(view.points))
  const winners = players.filter(({ id }) => view.points[id] === best)
  // Un total plus grand que la partie : la soirée avait commencé avant elle.
  const evening = players.some(({ id }) => view.scores[id] !== view.points[id])
  const classics = [...view.classics].reverse()
  const kept = all ? classics : classics.slice(0, 5)
  return (
    <>
      {shown && <Confetti />}
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <Title sub={shown ? 'L’élégance n’a pas gagné, mais elle a participé.' : undefined}>
          {shown ? `Victoire pour ${listNames(winners.map(({ name }) => name))}` : 'Podium'}
        </Title>
        <Podium players={players} scores={view.points} />
        {shown && (
          <div className="animate-rise">
            <SectionTitle>Les phrases cultes</SectionTitle>
            <ul className="flex flex-col gap-3">
              {kept.map(({ blue, cards, author }, i) => (
                <li key={i}>
                  <BlueCard compact text={blue} cards={cards}>
                    <div className="mt-3 text-white">
                      <Signature author={author} players={players} />
                    </div>
                  </BlueCard>
                </li>
              ))}
            </ul>
            {kept.length < classics.length && (
              <Button tone="ghost" size="sm" className="mt-2" onClick={() => setAll(true)}>
                Voir les {classics.length} phrases
              </Button>
            )}
            <SectionTitle>{evening ? 'Scores de la soirée' : 'Scores'}</SectionTitle>
            <ScoreBoard players={players} scores={view.scores} />
          </div>
        )}
      </Stage>
    </>
  )
}
