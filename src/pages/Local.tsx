import { countProblem } from '@/games/count'
import { GAME_LIST } from '@/games/registry'
import { activePlayers, useRoster } from '@/store/players'
import { GameCard } from '@/ui/GameParts'
import { Page, SectionTitle } from '@/ui/layout'
import { Roster } from '@/ui/Roster'

/** Mode 1 téléphone : on note qui joue, puis on choisit le jeu. */
export function Local() {
  const players = useRoster((state) => state.players)
  const count = activePlayers(players).length
  const games = GAME_LIST.filter((game) => game.modes.includes('local'))
  return (
    <Page back="/" title="Un seul téléphone">
      <SectionTitle aside={count > 0 && `${count} présent${count > 1 ? 's' : ''}`}>
        Qui joue ?
      </SectionTitle>
      <Roster />
      <SectionTitle>À quoi ?</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        {games.map((game) => (
          <GameCard
            key={game.id}
            game={game}
            to={`/telephone/${game.id}`}
            blocked={countProblem(game.id, count)}
          />
        ))}
      </div>
    </Page>
  )
}
