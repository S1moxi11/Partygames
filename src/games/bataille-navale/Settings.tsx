import type { SettingsProps } from '@/games/types'
import { Choice, Fields, Toggle } from '@/ui/fields'
import { CHAIN_MAX, FLEETS, gridSize, POINTS, SIZES, type NavalConfig } from './engine'

const fleetHint = (lengths: readonly number[]) =>
  `${lengths.length} bateaux, de ${lengths.join(', ').replace(/, (\d)$/, ' et $1')} cases`

export function Settings({ config, onChange, players, mode }: SettingsProps<NavalConfig>) {
  const set = (patch: Partial<NavalConfig>) => onChange({ ...config, ...patch })
  const local = mode === 'local'
  const cup = local && players.length > 2 && config.format === 'tournoi'
  const turns = local || config.tempo === 'tour'
  const side = gridSize({ ...config, size: 0 }, cup ? 2 : players.length)

  return (
    <Fields>
      {local && players.length > 2 && (
        <Choice
          label="Format"
          options={[
            {
              value: 'tournoi',
              label: 'Tournoi',
              hint: `Des duels rapides, ${players.length - 1} au total. Qui coule est éliminé, jusqu’à la finale.`,
            },
            {
              value: 'arene',
              label: 'Arène',
              hint: 'Tout le monde dans la même mer, le téléphone fait le tour de la table.',
            },
          ]}
          value={config.format}
          onChange={(format) => set({ format })}
        />
      )}
      {!local && (
        <Choice
          label="Rythme"
          options={[
            {
              value: 'salve',
              label: 'Salves',
              hint: 'Chacun verrouille sa case, puis tous les obus partent ensemble. Personne n’attend.',
            },
            {
              value: 'tour',
              label: 'Chacun son tour',
              hint: 'Un joueur tire pendant que les autres regardent son viseur trembler.',
            },
          ]}
          value={config.tempo}
          onChange={(tempo) => set({ tempo })}
        />
      )}
      {turns && (
        <Choice
          label="Tirs par tour"
          options={[
            { value: 'un', label: 'Un seul', hint: 'Un obus, et on passe la main.' },
            {
              value: 'rejoue',
              label: 'Touché, on rejoue',
              hint: `Un obus de plus à chaque bateau touché, ${CHAIN_MAX} au maximum.`,
            },
            { value: 'trois', label: 'Trois', hint: 'Trois obus par tour, quoi qu’il arrive.' },
          ]}
          value={config.volley}
          onChange={(volley) => set({ volley })}
        />
      )}
      <Choice
        label="Flotte"
        options={[
          { value: 'legere', label: 'Légère', hint: fleetHint(FLEETS.legere) },
          { value: 'normale', label: 'Normale', hint: fleetHint(FLEETS.normale) },
          { value: 'grande', label: 'Grande', hint: fleetHint(FLEETS.grande) },
        ]}
        value={config.fleet}
        onChange={(fleet) => set({ fleet })}
      />
      <Choice
        label="Grille"
        options={[
          {
            value: 0,
            label: 'Auto',
            hint: `${side} × ${side}, adaptée à ${cup ? 'un duel' : `${players.length} joueurs`}. Des flottes différentes peuvent se superposer.`,
          },
          ...SIZES.map((size) => ({
            value: size as number,
            label: `${size}`,
            hint: `${size} × ${size} cases, partagées par tout le monde`,
          })),
        ]}
        value={config.size}
        onChange={(size) => set({ size })}
      />
      <Choice
        label="Temps pour tirer"
        options={[
          { value: 0, label: 'Libre' },
          { value: 15, label: '15 s' },
          { value: 30, label: '30 s' },
          { value: 60, label: '1 min' },
        ]}
        value={config.seconds}
        onChange={(seconds) => set({ seconds })}
      />
      {!cup && (
        <Choice
          label="Victoire"
          options={[
            {
              value: 'survie',
              label: 'Dernier à flot',
              hint: 'La dernière flotte qui flotte encore gagne la partie.',
            },
            {
              value: 'points',
              label: 'Aux points',
              hint: `Touché ${POINTS.touche} point, coulé ${POINTS.coule} de plus, dernier survivant ${POINTS.survie}.`,
            },
          ]}
          value={config.goal}
          onChange={(goal) => set({ goal })}
        />
      )}
      <Toggle
        label="Radar"
        hint="Une fois par partie, compter les cases ennemies autour d’un point au lieu de tirer"
        checked={config.radar}
        onChange={(radar) => set({ radar })}
      />
      <Toggle
        label="Tempête"
        hint="Quand la partie s’éternise, la foudre frappe au hasard, de plus en plus fort"
        checked={config.storm}
        onChange={(storm) => set({ storm })}
      />
    </Fields>
  )
}
