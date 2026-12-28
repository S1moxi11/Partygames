import { ImageDown } from 'lucide-react'
import { useState } from 'react'
import type { Player } from '@/core/engine'
import { findPlayer, listNames } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, ScoreBoard } from '@/ui/people'
import { cardVersion, SaveSheet, type Souvenir } from '@/ui/SaveSheet'
import { useCue } from '@/ui/useCue'
import { insightCard } from './card'
import type { Award, InsightAction, InsightView } from './engine'
import { momentsFrom } from './journal'
import { headlineOf, recapOf } from './souvenir'

type Props = ScreenProps<InsightView, InsightAction>

function recognised({ hits, tries }: Award): string {
  if (hits === 0) return `Aucune réponse reconnue en ${tries} essais`
  return `${hits} réponse${hits > 1 ? 's' : ''} reconnue${hits > 1 ? 's' : ''} sur ${tries}`
}

const AWARDS: Record<Award['kind'], { title: string; detail(award: Award): string }> = {
  flair: { title: 'Sixième sens', detail: ({ hits, tries }) => `${hits} bonnes intuitions sur ${tries}` },
  livre: { title: 'Livre ouvert', detail: (award) => recognised(award) },
  mystere: { title: 'Mystère ambulant', detail: (award) => recognised(award) },
  plume: {
    title: 'La plus belle plume',
    detail: ({ hits }) => `${hits} portrait${hits > 1 ? 's' : ''} préféré${hits > 1 ? 's' : ''}`,
  },
  vedette: {
    title: 'Sous les projecteurs',
    detail: ({ hits }) => `${hits} désignation${hits > 1 ? 's' : ''}`,
  },
}

export function End({ view, match, players, host, again, exit }: Props) {
  const { winners, text } = headlineOf(view, players)
  const [saving, setSaving] = useState<Souvenir | null>(null)
  const keep = () => {
    const recap = recapOf(view, players, momentsFrom(match))
    if (!recap) return
    setSaving({
      title: 'Garder les révélations',
      versions: [cardVersion(insightCard(recap, players))],
    })
  }
  useCue('fin', () => {
    play('win')
    buzz('good')
  })
  return (
    <>
      <Confetti />
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <div className="mb-3 flex flex-wrap justify-center gap-3 pt-2">
          {winners.map((player) => (
            <Avatar
              key={player.id}
              player={player}
              size={winners.length > 2 ? 'lg' : 'xl'}
              className="animate-pop"
            />
          ))}
        </div>
        <Title sub={winners.length > 0 ? 'Personne ici n’a plus de secrets.' : 'Vous avez encore tout à découvrir.'}>
          {text}
        </Title>
        {view.awards.length > 0 && (
          <ul className="mb-2 grid grid-cols-2 gap-2.5">
            {view.awards.map((award, index) => (
              <Trophy key={award.kind} award={award} index={index} players={players} />
            ))}
          </ul>
        )}
        <SectionTitle>Scores</SectionTitle>
        <ScoreBoard players={players} scores={view.scores} />
        <Button tone="glass" className="mt-4" icon={<ImageDown />} onClick={keep}>
          Exporter les révélations
        </Button>
        {view.quotes.length > 0 && (
          <>
            <SectionTitle>Portraits à encadrer</SectionTitle>
            <ul className="flex flex-col gap-2.5">
              {view.quotes.map((quote) => (
                <li key={quote.question + quote.author} className="rounded-3xl bg-white/7 px-4 py-3.5">
                  <p className="text-[0.9375rem] text-ink-2">{quote.question}</p>
                  <p className="mt-1 text-xl leading-snug font-bold break-words">{quote.text}</p>
                  <p className="mt-2 flex items-center gap-2 text-[0.9375rem] text-ink-2">
                    <Avatar player={findPlayer(players, quote.author)} size="xs" />
                    {findPlayer(players, quote.author).name}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </Stage>
      <SaveSheet souvenir={saving} onClose={() => setSaving(null)} />
    </>
  )
}

function Trophy({ award, index, players }: { award: Award; index: number; players: Player[] }) {
  const { title, detail } = AWARDS[award.kind]
  const winners = award.players.map((id) => findPlayer(players, id))
  return (
    <li
      className="flex animate-rise flex-col items-center gap-1 rounded-3xl bg-white/7 px-2.5 py-3.5 text-center"
      style={{ animationDelay: `${200 + index * 120}ms` }}
    >
      <span className="mb-1 flex">
        {winners.slice(0, 4).map((player, i) => (
          <Avatar key={player.id} player={player} size="sm" className={i > 0 ? '-ml-2' : ''} />
        ))}
      </span>
      <span className="text-sm font-bold text-accent">{title}</span>
      <span className="text-lg leading-tight font-bold break-words">
        {listNames(winners.map(({ name }) => name))}
      </span>
      <span className="text-sm text-balance text-ink-2">{detail(award)}</span>
    </li>
  )
}
