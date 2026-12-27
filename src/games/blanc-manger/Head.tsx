import { Crown } from 'lucide-react'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { Avatar } from '@/ui/Avatar'
import { Badge } from '@/ui/layout'
import { Timer } from '@/ui/Timer'
import type { CocoAction, CocoView } from './engine'

type Props = Pick<ScreenProps<CocoView, CocoAction>, 'view' | 'players' | 'now'>

/** Manche, chrono et Maître du moment. */
export function Head({ view, players, now }: Props) {
  const master = findPlayer(players, view.master)
  return (
    <div className="mb-3 flex min-h-8 items-center gap-2.5">
      <Badge>Manche {view.turn + 1}</Badge>
      <span className="flex flex-1 justify-end">
        {view.endsAt !== null && (
          <Timer endsAt={view.endsAt} total={view.seconds} now={now} className="flex-1" />
        )}
      </span>
      <span className="flex min-w-0 shrink items-center gap-1.5 font-semibold">
        <Crown className="size-4.25 shrink-0 text-warn" aria-label="Maître" />
        <Avatar player={master} size="xs" />
        <span className="truncate">{master.name}</span>
      </span>
    </div>
  )
}
