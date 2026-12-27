import type { SettingsProps } from '@/games/types'
import { Chips, Choice, Fields, Stepper } from '@/ui/fields'
import { FORMATS, MOODS, type InsightConfig } from './engine'

export function Settings({ config, onChange, players, mode }: SettingsProps<InsightConfig>) {
  const set = (patch: Partial<InsightConfig>) => onChange({ ...config, ...patch })
  const formats = FORMATS.filter(({ min }) => players.length >= min)
  const only = config.moods.length === 1 && MOODS.find(({ id }) => id === config.moods[0])
  return (
    <Fields>
      <Chips
        label="Ambiance"
        hint={only ? only.note : 'Mélange les registres, ou reste dans un seul'}
        options={MOODS.map(({ id, nom }) => ({ value: id, label: nom }))}
        selected={config.moods}
        onChange={(moods) => set({ moods })}
      />
      {formats.length > 1 && (
        <Chips
          label="Épreuves"
          hint={
            mode === 'local'
              ? 'Pour « Qui a écrit ça ? », le téléphone passe dans toutes les mains'
              : 'Elles alternent d’une question à l’autre'
          }
          options={formats.map(({ id, nom }) => ({ value: id, label: nom }))}
          selected={config.formats}
          onChange={(next) => set({ formats: next })}
        />
      )}
      <Stepper
        label="Questions"
        value={config.count}
        min={3}
        max={20}
        onChange={(count) => set({ count })}
      />
      {mode === 'online' && (
        <Choice
          label="Temps pour répondre"
          options={[
            { value: 0, label: 'Libre' },
            { value: 45, label: '45 s' },
            { value: 60, label: '1 min' },
            { value: 90, label: '1 min 30' },
          ]}
          value={config.seconds}
          onChange={(seconds) => set({ seconds })}
        />
      )}
    </Fields>
  )
}
