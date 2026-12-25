import type { SettingsProps } from '@/games/types'
import { Chips, Choice, Fields, Stepper } from '@/ui/fields'
import type { Config } from '.'
import { buildDeck, CENTER, maxWolves, SPECIALS } from './engine'
import { ROLES } from './roles'

const MINUTES = [3, 4, 5, 7].map((value) => ({ value, label: `${value} min` }))

export function Settings({ config, onChange, players, mode }: SettingsProps<Config>) {
  const set = (patch: Partial<Config>) => onChange({ ...config, ...patch })
  const count = players.length
  const deck = buildDeck(config, count)
  const villagers = deck.filter((role) => role === 'villageois').length

  return (
    <div className="flex flex-col gap-3">
      <Fields>
        <Stepper
          label="Loups"
          hint={`Parmi ${count + CENTER} cartes, dont ${CENTER} restent au centre`}
          value={config.wolves}
          min={1}
          max={maxWolves(count, config.specials.length)}
          onChange={(wolves) => set({ wolves })}
        />
        <Chips
          label="Rôles spéciaux"
          hint={
            villagers > 0
              ? `Et ${villagers} villageois pour compléter.`
              : 'Aucun simple villageois dans cette partie.'
          }
          options={SPECIALS.map((role) => ({
            value: role,
            label: `${ROLES[role].emoji} ${ROLES[role].nom}`,
          }))}
          selected={config.specials}
          onChange={(specials) => set({ specials })}
        />
      </Fields>
      <Fields>
        <Choice
          label="Débat"
          options={MINUTES}
          value={config.minutes}
          onChange={(minutes) => set({ minutes })}
        />
        {mode === 'local' && (
          <Choice
            label="Vote"
            options={[
              {
                value: 'main',
                label: 'À main levée',
                hint: 'Tout le monde pointe, le téléphone enregistre.',
              },
              { value: 'secret', label: 'Secret', hint: 'Le téléphone circule pour voter.' },
            ]}
            value={config.secretVote ? 'secret' : 'main'}
            onChange={(value) => set({ secretVote: value === 'secret' })}
          />
        )}
      </Fields>
    </div>
  )
}
