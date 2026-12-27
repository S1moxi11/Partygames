import { ChevronRight, SkipForward } from 'lucide-react'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { play } from '@/lib/sound'
import { Button } from '@/ui/Button'
import { Stage, Title } from '@/ui/layout'
import { useCue } from '@/ui/useCue'
import { BlueCard } from './cards'
import type { CocoAction, CocoView } from './engine'
import { Head } from './Head'

/** 1 téléphone : le Maître lit la carte à la table avant de faire tourner l'appareil. */
export function Announce({ view, players, now, send }: ScreenProps<CocoView, CocoAction>) {
  const master = findPlayer(players, view.master)
  useCue(view.blue, () => play('turn'))
  return (
    <Stage
      footer={
        <>
          <Button size="lg" icon={<ChevronRight />} onClick={() => send({ type: 'annoncer' })}>
            C’est lu, au premier joueur
          </Button>
          <Button tone="ghost" icon={<SkipForward />} onClick={() => send({ type: 'passer' })}>
            Une autre carte bleue
          </Button>
        </>
      }
    >
      <Head view={view} players={players} now={now} />
      <div className="flex flex-1 flex-col justify-center pb-6">
        <Title sub="Lis la carte à voix haute, puis fais tourner le téléphone.">
          {master.name}, à toi de lire
        </Title>
        <BlueCard key={view.blue} text={view.blue} className="animate-pop" />
      </div>
    </Stage>
  )
}
