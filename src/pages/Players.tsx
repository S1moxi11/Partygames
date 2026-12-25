import { useRoster } from '@/store/players'
import { Page } from '@/ui/layout'
import { Roster } from '@/ui/Roster'

export function Players() {
  const empty = useRoster((state) => state.players.length === 0)
  return (
    <Page back title="Mes joueurs">
      <Roster />
      <p className="mt-5 px-2 text-center text-ink-3">
        {empty
          ? 'Ajoute tes amis une fois, ils seront là à la prochaine soirée.'
          : 'Décoche les absents. L’ordre de la liste est celui dans lequel le téléphone circule.'}
      </p>
    </Page>
  )
}
