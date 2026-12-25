import type { SettingsProps } from '@/games/types'
import { Chips, Choice, Fields, Toggle } from '@/ui/fields'
import { MOODS, type QuiPourraitConfig } from './engine'

const COUNTS = [10, 15, 20, 30].map((value) => ({ value, label: String(value) }))

export function Settings({ config, onChange, mode }: SettingsProps<QuiPourraitConfig>) {
  const set = (patch: Partial<QuiPourraitConfig>) => onChange({ ...config, ...patch })
  const notes = MOODS.filter((mood) => config.moods.includes(mood.id)).map((mood) => mood.note)
  return (
    <Fields>
      <Chips
        label="Ambiance"
        hint={notes.join('. ') || 'Aucune ambiance choisie.'}
        options={MOODS.map(({ id, nom }) => ({ value: id, label: nom }))}
        selected={config.moods}
        onChange={(moods) => set({ moods })}
      />
      <Choice
        label="Questions"
        options={COUNTS}
        value={config.count}
        onChange={(count) => set({ count })}
      />
      {mode === 'online' && (
        <Toggle
          label="Montrer qui a voté quoi"
          hint="Sinon, seuls les pourcentages s’affichent"
          checked={config.showVoters}
          onChange={(showVoters) => set({ showVoters })}
        />
      )}
    </Fields>
  )
}
