import { Skull, Swords } from 'lucide-react'
import type { Player, PlayerId } from '@/core/engine'
import { findPlayer, listNames } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { BoardStage, SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, ScoreBoard } from '@/ui/people'
import { useCue } from '@/ui/useCue'
import { Battle } from './Battle'
import type { NavalAction, NavalView } from './engine'
import { Placement } from './Placement'
import { Hull, Marks, Sea } from './Sea'

type Props = ScreenProps<NavalView, NavalAction>

export function Screen(props: Props) {
  switch (props.view.phase) {
    case 'placement':
      return <Placement {...props} />
    case 'duel':
      return <Interlude {...props} />
    case 'fin':
      return <End {...props} />
    default:
      return <Battle {...props} />
  }
}

/** La mer découverte : toutes les flottes, et tout ce qui leur est tombé dessus. */
function Chart({
  view,
  players,
  className,
}: {
  view: NavalView
  players: Player[]
  className?: string
}) {
  const { size, wrecks } = view
  const sunk = new Set(wrecks.map((ship) => `${ship.player}:${ship.at}:${ship.down}`))
  return (
    <Sea size={size} label="La mer, flottes découvertes" className={className}>
      {Object.entries(view.fleets ?? {}).flatMap(([id, ships]) =>
        ships.map((ship) => {
          const key = `${id}:${ship.at}:${ship.down}`
          return (
            <Hull
              key={key}
              ship={ship}
              size={size}
              color={findPlayer(players, id).color}
              wreck={sunk.has(key)}
            />
          )
        }),
      )}
      <Marks marks={view.marks} last={[]} size={size} players={players} />
    </Sea>
  )
}

/** Tournoi en 1 téléphone : résultat d'un duel, et annonce du suivant. */
function Interlude({ view, players, host, send }: Props) {
  const { winner, next, index, total } = view.duel!
  const champion = findPlayer(players, winner!)
  const loser = findPlayer(players, view.crew.find(({ id }) => id !== winner)!.id)
  useCue(`duel:${index}`, () => {
    play('win')
    buzz('good')
  })
  return (
    <BoardStage
      above={
        <Title sub={`${loser.name} rejoint les poissons.`}>{champion.name} remporte le duel</Title>
      }
      board={<Chart view={view} players={players} />}
      min="min-h-44"
      max="max-h-80"
      footer={
        host && (
          <Button size="lg" icon={<Swords />} onClick={() => send({ type: 'suite' })}>
            {index + 1 === total ? 'Jouer la finale' : 'Duel suivant'}
          </Button>
        )
      }
    >
      <SectionTitle aside={`${index + 1} sur ${total}`}>
        {index + 1 === total ? 'La finale' : 'Prochain duel'}
      </SectionTitle>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <Rival player={findPlayer(players, next[0]!)} />
        <Swords className="size-7.5 text-accent" />
        <Rival player={findPlayer(players, next[1]!)} />
      </div>
    </BoardStage>
  )
}

function Rival({ player }: { player: Player }) {
  return (
    <span className="flex min-w-0 flex-col items-center gap-2">
      <Avatar player={player} size="lg" className="animate-pop" />
      <span className="w-full truncate text-center text-lg font-bold">{player.name}</span>
    </span>
  )
}

function End({ view, players, host, again, exit }: Props) {
  const { winners, ranking, goal, duel } = view
  const names = listNames(winners.map((id) => findPlayer(players, id).name))
  const several = winners.length > 1
  useCue('fin', () => {
    play('win')
    buzz('good')
  })
  const sub = duel
    ? 'Tournoi remporté sans prendre l’eau.'
    : goal === 'points'
      ? `${view.gained[winners[0]!] ?? 0} points au tableau de chasse.`
      : several
        ? 'Coulés par la même salve, sauvés par leur tableau de chasse.'
        : 'Dernière flotte à flot.'
  return (
    <>
      <Confetti />
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <div className="mb-3 flex flex-wrap justify-center gap-3 pt-2">
          {winners.map((id) => (
            <Avatar key={id} player={findPlayer(players, id)} size={several ? 'lg' : 'xl'} className="animate-pop" />
          ))}
        </div>
        <Title sub={sub}>
          {names} {several ? 'règnent' : 'règne'} sur les mers
        </Title>
        <SectionTitle>Classement</SectionTitle>
        <ol className="flex flex-col gap-2">
          {ranking.map((group, index) => {
            const rank = ranking.slice(0, index).reduce((sum, list) => sum + list.length, 1)
            // Coulés par la même salve : même rang, le meilleur tireur en tête.
            return [...group]
              .sort((a, b) => (view.gained[b] ?? 0) - (view.gained[a] ?? 0))
              .map((id) => <Sailor key={id} id={id} rank={rank} view={view} players={players} />)
          })}
        </ol>
        <SectionTitle>La mer, vue d’en haut</SectionTitle>
        <Chart
          view={view}
          players={players}
          className="max-w-80 flat:max-w-[min(20rem,var(--pane-h))]"
        />
        {view.round > 1 && (
          <>
            <SectionTitle>Scores de la soirée</SectionTitle>
            <ScoreBoard players={players} scores={view.scores} gained={view.gained} />
          </>
        )}
      </Stage>
    </>
  )
}

interface SailorProps {
  id: PlayerId
  rank: number
  view: NavalView
  players: Player[]
}

/** Tableau de chasse d'un joueur. */
function Sailor({ id, rank, view, players }: SailorProps) {
  const player = findPlayer(players, id)
  const { shots, hits, sunk } = view.tally[id] ?? { shots: 0, hits: 0, sunk: 0 }
  const points = view.gained[id] ?? 0
  return (
    <li
      className="flex min-h-16 animate-rise items-center gap-3 rounded-2xl bg-white/7 px-3 py-2"
      style={{ animationDelay: `${rank * 60}ms` }}
    >
      <span className="w-5 text-center font-bold text-ink-3">{rank}</span>
      <Avatar player={player} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{player.name}</span>
        <span className="flex items-center gap-1 text-[0.9375rem] text-ink-2">
          {shots > 0 ? `${hits} sur ${shots} au but` : 'Pas un tir'}
          {sunk > 0 && (
            <>
              , <Skull className="size-3.75" aria-hidden /> {sunk}
              <span className="sr-only"> {sunk > 1 ? 'bateaux coulés' : 'bateau coulé'}</span>
            </>
          )}
        </span>
      </span>
      <span className="text-right text-lg font-bold tabular-nums">
        {points} <span className="text-sm font-medium text-ink-3">{points > 1 ? 'pts' : 'pt'}</span>
      </span>
    </li>
  )
}
