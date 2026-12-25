import type { SettingsProps } from '@/games/types'
import { Chips, Choice, Fields, Stepper, Toggle } from '@/ui/fields'
import { FUSES, KINDS, type BombeConfig, type Fuse } from './engine'

const FUSE_OPTIONS = (Object.keys(FUSES) as Fuse[]).map((value) => ({
  value,
  label: FUSES[value].nom,
  hint: `Explose entre ${FUSES[value].min} et ${FUSES[value].max} secondes.`,
}))

export function Settings({ config, onChange }: SettingsProps<BombeConfig>) {
  const set = (patch: Partial<BombeConfig>) => onChange({ ...config, ...patch })
  const [last] = config.kinds.slice(-1)
  const example = KINDS.find((kind) => kind.id === last)?.exemple
  return (
    <Fields>
      <Choice
        label="Mèche"
        options={FUSE_OPTIONS}
        value={config.fuse}
        onChange={(fuse) => set({ fuse })}
      />
      <Stepper
        label="Vies"
        hint="Chaque explosion en coûte une"
        value={config.lives}
        min={1}
        max={5}
        onChange={(lives) => set({ lives })}
      />
      <Chips
        label="Défis"
        hint={example && `Par exemple : ${example}`}
        options={KINDS.map(({ id, nom }) => ({ value: id, label: nom }))}
        selected={config.kinds}
        onChange={(kinds) => set({ kinds })}
      />
      <Toggle
        label="Gages"
        hint="La personne qui saute tire un gage"
        checked={config.dares}
        onChange={(dares) => set({ dares })}
      />
    </Fields>
  )
}
