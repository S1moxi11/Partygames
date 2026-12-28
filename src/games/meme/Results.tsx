import { ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { findPlayer, listNames } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { Button } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, ScoreBoard } from '@/ui/people'
import { Podium, PODIUM_MS } from '@/ui/Podium'
import { SaveSheet, type Souvenir } from '@/ui/SaveSheet'
import { MemeCard, souvenirOf, Thumbnails } from './Album'
import type { Meme as MemeData, MemeAction, MemeView } from './engine'

type Props = ScreenProps<MemeView, MemeAction>

/** Vrai une fois le podium monté : la suite ne doit rien dévoiler. */
function useSuspense(): boolean {
  const [over, setOver] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setOver(true), PODIUM_MS)
    return () => clearTimeout(id)
  }, [])
  return over
}

/** Fin de manche : podium, puis les mèmes signés. */
export function Round({ view, players, host, send }: Props) {
  const shown = useSuspense()
  const [saving, setSaving] = useState<Souvenir | null>(null)
  const keep = (meme: MemeData) => setSaving(souvenirOf(view, meme, players))
  const { results } = view
  const top = results[0]!
  const flop = results.every(({ points }) => points === 0)
  const last = view.turn + 1 === view.rounds
  return (
    <>
      <Stage
        footer={
          host ? (
            <Button size="lg" icon={<ChevronRight />} onClick={() => send({ type: 'suite' })}>
              {last ? 'Voir le podium final' : 'Manche suivante'}
            </Button>
          ) : (
            <p className="py-3 text-center text-ink-2">L’hôte lance la suite…</p>
          )
        }
      >
        <Title sub={flop ? 'Aucun pouce levé. Même pas par pitié.' : undefined}>
          {flop ? 'Personne n’a ri' : `Manche ${view.turn + 1}`}
        </Title>
        {!flop && <Podium players={players} scores={view.gained} />}
        {(shown || flop) && (
          <div className="animate-rise">
            <SectionTitle>{flop ? 'Les mèmes' : 'Le mème de la manche'}</SectionTitle>
            <MemeCard meme={top} players={players} onSave={() => keep(top)} />
            {results.length > 1 && !flop && <SectionTitle>Les autres mèmes</SectionTitle>}
            {/* Deux par rangée quand il y a la place, sur une tablette par exemple. */}
            <div className={cx('@container', flop && 'mt-3')}>
              <div className="grid gap-3 @min-[28rem]:grid-cols-2">
                {results.slice(1).map((meme) => (
                  <MemeCard
                    key={meme.author}
                    meme={meme}
                    players={players}
                    onSave={() => keep(meme)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </Stage>
      <SaveSheet souvenir={saving} onClose={() => setSaving(null)} />
    </>
  )
}

/** Fin de partie : grand podium, mème de la soirée et album complet. */
export function End({ view, players, host, again, exit }: Props) {
  const shown = useSuspense()
  const [saving, setSaving] = useState<Souvenir | null>(null)
  const keep = (meme: MemeData) => setSaving(souvenirOf(view, meme, players))
  const { results, scores } = view
  const best = Math.max(0, ...Object.values(scores))
  const winners = players.filter(({ id }) => best > 0 && scores[id] === best)
  const top = results[0]
  return (
    <>
      {shown && winners.length > 0 && <Confetti />}
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <Title sub={shown && winners.length > 0 ? 'Internet peut trembler.' : undefined}>
          {!shown
            ? 'Podium final'
            : winners.length > 0
              ? `Victoire pour ${listNames(winners.map(({ name }) => name))}`
              : 'Une soirée sans pouce levé'}
        </Title>
        <Podium players={players} scores={scores} />
        {shown && (
          <div className="animate-rise">
            {top && (
              <>
                <SectionTitle aside={`signé ${findPlayer(players, top.author).name}`}>
                  Le mème de la soirée
                </SectionTitle>
                <MemeCard meme={top} players={players} onSave={() => keep(top)} />
              </>
            )}
            <SectionTitle>Scores</SectionTitle>
            <ScoreBoard players={players} scores={scores} />
            {results.length > 1 && (
              <>
                <SectionTitle>L’album</SectionTitle>
                <Thumbnails memes={results} players={players} onOpen={keep} />
              </>
            )}
          </div>
        )}
      </Stage>
      <SaveSheet souvenir={saving} onClose={() => setSaving(null)} />
    </>
  )
}
