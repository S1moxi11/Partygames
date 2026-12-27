import type { SettingsProps } from '@/games/types'
import { Choice, Fields, Stepper, Toggle } from '@/ui/fields'
import type { MemeConfig } from './engine'

export function Settings({ config, onChange, mode }: SettingsProps<MemeConfig>) {
  const set = (patch: Partial<MemeConfig>) => onChange({ ...config, ...patch })
  return (
    <Fields>
      <Stepper
        label="Manches"
        hint="Une nouvelle image à chaque manche"
        value={config.rounds}
        min={1}
        max={6}
        onChange={(rounds) => set({ rounds })}
      />
      <Choice
        label="Temps pour écrire"
        hint={mode === 'local' ? 'Pour chaque joueur, à son tour' : undefined}
        options={[
          { value: 60, label: '1 min' },
          { value: 90, label: '1 min 30' },
          { value: 120, label: '2 min' },
          { value: 0, label: 'Libre' },
        ]}
        value={config.seconds}
        onChange={(seconds) => set({ seconds })}
      />
      <Toggle
        label="Thème imposé"
        hint="« Les repas de famille », « Le télétravail »…"
        checked={config.themed}
        onChange={(themed) => set({ themed })}
      />
    </Fields>
  )
}
