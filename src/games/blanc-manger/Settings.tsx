import type { SettingsProps } from '@/games/types'
import { Choice, Fields, Stepper, Toggle } from '@/ui/fields'
import type { Ambiance, CocoConfig } from './engine'

const MOODS: { value: Ambiance; label: string; hint: string }[] = [
  { value: 'fun', label: 'Fun', hint: 'Absurde, sans carte coquine.' },
  { value: 'melange', label: 'Mélange', hint: 'Une carte sur trois est coquine. Entre adultes.' },
  { value: 'hot', label: 'Hot 18+', hint: 'Deux cartes sur trois sont coquines. Entre adultes.' },
]

export function Settings({ config, onChange }: SettingsProps<CocoConfig>) {
  const set = (patch: Partial<CocoConfig>) => onChange({ ...config, ...patch })
  return (
    <Fields>
      <Choice
        label="Points pour gagner"
        options={[3, 5, 7, 10].map((value) => ({ value, label: String(value) }))}
        value={config.goal}
        onChange={(goal) => set({ goal })}
      />
      <Choice
        label="Ambiance des cartes"
        options={MOODS}
        value={config.ambiance}
        onChange={(ambiance) => set({ ambiance })}
      />
      <Stepper
        label="Cartes en main"
        value={config.hand}
        min={7}
        max={10}
        onChange={(hand) => set({ hand })}
      />
      <Choice
        label="Temps pour choisir"
        hint={config.seconds > 0 ? 'Trop tard ? Une carte part au hasard.' : undefined}
        options={[
          { value: 45, label: '45 s' },
          { value: 90, label: '1 min 30' },
          { value: 0, label: 'Libre' },
        ]}
        value={config.seconds}
        onChange={(seconds) => set({ seconds })}
      />
      <Toggle
        label="Le Hasard joue aussi"
        hint="Une carte tirée du paquet se glisse parmi les réponses"
        checked={config.luck}
        onChange={(luck) => set({ luck })}
      />
    </Fields>
  )
}
