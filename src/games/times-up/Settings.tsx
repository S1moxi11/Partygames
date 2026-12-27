import { Shuffle } from 'lucide-react'
import type { CSSProperties } from 'react'
import { findPlayer } from '@/core/players'
import { shuffle } from '@/core/random'
import type { SettingsProps } from '@/games/types'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Chips, Choice, Fields, Stepper } from '@/ui/fields'
import { THEMES, type TimesUpConfig } from './engine'
import { dealTeams, maxTeams, moveToNext } from './teams'

const SECONDS = [30, 45, 60].map((value) => ({ value, label: `${value} s` }))
const CARDS = [20, 30, 40].map((value) => ({ value, label: String(value) }))

export function Settings({ config, onChange, players }: SettingsProps<TimesUpConfig>) {
  const set = (patch: Partial<TimesUpConfig>) => onChange({ ...config, ...patch })
  const ids = players.map((player) => player.id)
  const { teams } = config

  return (
    <div className="flex flex-col gap-3">
      <Fields>
        <Stepper
          label="Équipes"
          value={teams.length}
          min={2}
          max={maxTeams(players.length)}
          onChange={(count) => set({ teams: dealTeams(ids, count) })}
        />
      </Fields>

      {players.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            {teams.map((team) => (
              <div
                key={team.color}
                style={{ '--c': team.color } as CSSProperties}
                className="min-w-0 rounded-3xl border border-[var(--c)]/55 bg-[color-mix(in_oklab,var(--c)_13%,transparent)] p-2.5"
              >
                <h3 className="px-1.5 py-1 font-bold text-[var(--c)]">{team.name}</h3>
                <ul className="mt-1 flex flex-col gap-1.5">
                  {team.players.map((id) => (
                    <li key={id}>
                      <button
                        type="button"
                        aria-label={`Changer ${findPlayer(players, id).name} d’équipe`}
                        className="flex min-h-12 w-full animate-pop items-center gap-2 rounded-2xl bg-black/25 px-2 text-left font-semibold active:scale-95"
                        onClick={() => {
                          play('tap')
                          buzz('tap')
                          set({ teams: moveToNext(teams, id) })
                        }}
                      >
                        <Avatar player={findPlayer(players, id)} size="xs" />
                        <span className="min-w-0 leading-tight break-words">
                          {findPlayer(players, id).name}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Button
            tone="glass"
            size="sm"
            icon={<Shuffle className="size-4.75" />}
            onClick={() => set({ teams: dealTeams(shuffle(Math.random, ids), teams.length) })}
          >
            Mélanger les équipes
          </Button>
          <p className="px-2 text-center text-base text-ink-3">Touche un nom pour le changer d’équipe.</p>
        </>
      )}

      <Fields>
        <Choice
          label="Durée d’un tour"
          options={SECONDS}
          value={config.seconds}
          onChange={(seconds) => set({ seconds })}
        />
        <Choice
          label="Cartes en jeu"
          hint="Les mêmes cartes servent aux trois manches."
          options={CARDS}
          value={config.cards}
          onChange={(cards) => set({ cards })}
        />
        <Chips
          label="Thèmes"
          hint={config.themes.length === 0 ? 'Tous les thèmes sont en jeu.' : undefined}
          options={THEMES.map(({ id, nom }) => ({ value: id, label: nom }))}
          selected={config.themes}
          onChange={(themes) => set({ themes })}
        />
      </Fields>
    </div>
  )
}
