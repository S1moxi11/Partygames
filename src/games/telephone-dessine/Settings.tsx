import type { SettingsProps } from '@/games/types'
import { Choice, Fields } from '@/ui/fields'
import type { TelephoneConfig } from './engine'

const WRITE = [
  { value: 30, label: '30 s' },
  { value: 60, label: '1 min' },
  { value: 0, label: 'Libre' },
]

const DRAW = [
  { value: 45, label: '45 s' },
  { value: 90, label: '1 min 30' },
  { value: 150, label: '2 min 30' },
  { value: 0, label: 'Libre' },
]

export function Settings({ config, onChange, mode }: SettingsProps<TelephoneConfig>) {
  const set = (patch: Partial<TelephoneConfig>) => onChange({ ...config, ...patch })
  return (
    <Fields>
      <Choice
        label="Première phrase"
        options={[
          {
            value: 'ecrire',
            label: 'On l’écrit',
            hint:
              mode === 'local'
                ? 'Le premier joueur invente la phrase de départ.'
                : 'Chacun invente la phrase de départ de sa chaîne.',
          },
          { value: 'hasard', label: 'Au hasard', hint: 'Une phrase absurde tombe du ciel.' },
        ]}
        value={config.start}
        onChange={(start) => set({ start: start === 'hasard' ? 'hasard' : 'ecrire' })}
      />
      <Choice
        label="Temps pour écrire"
        options={WRITE}
        value={config.write}
        onChange={(write) => set({ write })}
      />
      <Choice
        label="Temps pour dessiner"
        options={DRAW}
        value={config.draw}
        onChange={(draw) => set({ draw })}
      />
    </Fields>
  )
}
