import { ImageDown, Skull, Swords } from 'lucide-react'
import { useState } from 'react'
import type { Player } from '@/core/engine'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { BoardStage, SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, ScoreBoard } from '@/ui/people'
import { cardVersion, SaveSheet, type Souvenir } from '@/ui/SaveSheet'
import { useCue } from '@/ui/useCue'
import { Battle } from './Battle'
import { seaCard } from './card'
import type { NavalAction, NavalView } from './engine'
import { Placement } from './Placement'
import { Hull, Marks, Sea } from './Sea'
import { headlineOf, hullsOf, recapOf, standingsOf, type Standing } from './souvenir'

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
  const { size } = view
  return (
    <Sea size={size} label="La mer, flottes découvertes" className={className}>
      {hullsOf(view).map(({ ship, player, wreck }) => (
        <Hull
          key={`${player}:${ship.at}:${ship.down}`}
          ship={ship}
          size={size}
          color={findPlayer(players, player).color}
          wreck={wreck}
        />
      ))}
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
  const { winners, goal, duel } = view
  const [saving, setSaving] = useState<Souvenir | null>(null)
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
        <Title sub={sub}>{headlineOf(view, players)}</Title>
        <SectionTitle>Classement</SectionTitle>
        <ol className="flex flex-col gap-2">
          {standingsOf(view).map((standing) => (
            <Sailor key={standing.id} standing={standing} players={players} />
          ))}
        </ol>
        <SectionTitle>La mer, vue d’en haut</SectionTitle>
        <Chart
          view={view}
          players={players}
          className="max-w-80 flat:max-w-[min(20rem,var(--pane-h))]"
        />
        <Button
          tone="glass"
          className="mt-4"
          icon={<ImageDown />}
          onClick={() => {
            const recap = recapOf(view, players)
            if (!recap) return
            setSaving({
              title: 'Garder la bataille',
              versions: [cardVersion(seaCard(recap, players))],
            })
          }}
        >
          Exporter la bataille
        </Button>
        {view.round > 1 && (
          <>
            <SectionTitle>Scores de la soirée</SectionTitle>
            <ScoreBoard players={players} scores={view.scores} gained={view.gained} />
          </>
        )}
      </Stage>
      <SaveSheet souvenir={saving} onClose={() => setSaving(null)} />
    </>
  )
}

/** Tableau de chasse d'un joueur. */
function Sailor({ standing, players }: { standing: Standing; players: Player[] }) {
  const { id, rank, shots, hits, sunk, points } = standing
  const player = findPlayer(players, id)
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
