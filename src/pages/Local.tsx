import { countProblem } from '@/games/count'
import { GAME_LIST } from '@/games/registry'
import { activePlayers, useRoster } from '@/store/players'
import { GameCard, GameGrid } from '@/ui/GameParts'
import { Page, Panes, SectionTitle } from '@/ui/layout'
import { Roster } from '@/ui/Roster'

/** Mode 1 téléphone : on note qui joue, puis on choisit le jeu. */
export function Local() {
  const players = useRoster((state) => state.players)
  const count = activePlayers(players).length
  const games = GAME_LIST.filter((game) => game.modes.includes('local'))
  return (
    <Page wide back="/" title="Un seul téléphone">
      <Panes>
        <section>
          <SectionTitle aside={count > 0 && `${count} présent${count > 1 ? 's' : ''}`}>
            Qui joue ?
          </SectionTitle>
          <Roster />
        </section>
        <section>
          <SectionTitle>À quoi ?</SectionTitle>
          <GameGrid>
            {games.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                to={`/telephone/${game.id}`}
                blocked={countProblem(game.id, count)}
              />
            ))}
          </GameGrid>
        </section>
      </Panes>
    </Page>
  )
}
