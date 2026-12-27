import type { SettingsProps } from '@/games/types'
import { Chips, Choice, Fields, Stepper } from '@/ui/fields'
import { THEMES, type FauxArtisteConfig } from './engine'

const TURNS = [
  { value: 0, label: 'Un trait', hint: 'Le doigt se lève, c’est fini.' },
  { value: 10, label: '10 s', hint: 'Dix secondes de dessin libre.' },
  { value: 20, label: '20 s', hint: 'Vingt secondes de dessin libre.' },
]

export function Settings({ config, onChange, mode }: SettingsProps<FauxArtisteConfig>) {
  const set = (patch: Partial<FauxArtisteConfig>) => onChange({ ...config, ...patch })
  return (
    <Fields>
      <Choice
        label="À chaque passage"
        options={TURNS}
        value={config.chrono}
        onChange={(chrono) => set({ chrono })}
      />
      <Stepper
        label="Tours de table"
        value={config.laps}
        min={1}
        max={4}
        onChange={(laps) => set({ laps })}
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
      <Chips
        label="Catégories"
        hint={
          config.themes.length === 0
            ? 'Toutes les catégories sont en jeu, sauf « Hot 18+ », à ajouter si vous voulez.'
            : undefined
        }
        options={THEMES.map(({ id }) => ({ value: id, label: id }))}
        selected={config.themes}
        onChange={(themes) => set({ themes })}
      />
    </Fields>
  )
}
