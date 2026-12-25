import type { SettingsProps } from '@/games/types'
import { Chips, Choice, Fields, Stepper, Toggle } from '@/ui/fields'
import type { Config } from '.'
import { maxIntruders, suggestedRoles, THEMES } from './engine'

const DEBATES = [
  { value: 0, label: 'Libre', hint: 'Vous votez quand vous voulez.' },
  { value: 60, label: '1 min' },
  { value: 120, label: '2 min' },
  { value: 180, label: '3 min' },
]

export function Settings({ config, onChange, players, mode }: SettingsProps<Config>) {
  const set = (patch: Partial<Config>) => onChange({ ...config, ...patch })
  const { undercovers, whites } = config
  const count = players.length
  const room = maxIntruders(count)
  const advice = suggestedRoles(count)
  const civils = Math.max(0, count - undercovers - whites)

  return (
    <div className="flex flex-col gap-3">
      <Fields>
        <Stepper
          label="Undercovers"
          hint="Un mot voisin de celui des civils"
          value={undercovers}
          min={whites > 0 ? 0 : 1}
          max={Math.max(1, room - whites)}
          onChange={(value) => set({ undercovers: value })}
        />
        <Stepper
          label="Mr. White"
          hint="Aucun mot, il improvise"
          value={whites}
          min={undercovers > 0 ? 0 : 1}
          max={Math.max(0, room - undercovers)}
          onChange={(value) => set({ whites: value })}
        />
      </Fields>
      {count >= 3 && (
        <p className="px-2 text-base text-ink-2">
          {civils} civils face à {undercovers + whites} intrus.
          {(advice.undercovers !== undercovers || advice.whites !== whites) &&
            ` Conseillé à ${count} : ${advice.undercovers} + ${advice.whites}.`}
        </p>
      )}
      <Fields>
        {whites > 0 && (
          <Toggle
            label="Mr. White ne commence jamais"
            hint="Il entend au moins un indice avant de parler"
            checked={config.whiteNeverFirst}
            onChange={(whiteNeverFirst) => set({ whiteNeverFirst })}
          />
        )}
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
        <Choice
          label="Débat avant le vote"
          options={DEBATES}
          value={config.debate}
          onChange={(debate) => set({ debate })}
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
