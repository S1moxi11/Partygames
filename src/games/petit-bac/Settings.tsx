import { Plus, Shuffle, X } from 'lucide-react'
import { useState } from 'react'
import { shuffle } from '@/core/random'
import { clean, normalize } from '@/core/text'
import type { SettingsProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Button } from '@/ui/Button'
import { Choice, Fields, Stepper, Toggle } from '@/ui/fields'
import { Sheet } from '@/ui/Sheet'
import { CATEGORIES, CATEGORY_COUNT, PACKS, type PetitBacConfig } from './engine'

const SECONDS = [
  { value: 60, label: '1 min' },
  { value: 90, label: '1 min 30' },
  { value: 120, label: '2 min' },
  { value: 180, label: '3 min' },
]

export function Settings({ config, onChange, mode }: SettingsProps<PetitBacConfig>) {
  const set = (patch: Partial<PetitBacConfig>) => onChange({ ...config, ...patch })
  const [open, setOpen] = useState(false)
  const { categories } = config
  const same = (list: readonly string[]) =>
    list.length === categories.length && list.every((item) => categories.includes(item))

  return (
    <div className="flex flex-col gap-3">
      <div className="glass rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">Catégories</h3>
          <span className="text-ink-2">{categories.length}</span>
        </div>
        <ul className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <li key={category}>
              <button
                type="button"
                aria-label={`Retirer ${category}`}
                className="flex min-h-12 animate-pop items-center gap-1.5 rounded-2xl border border-accent bg-accent/20 pr-2.5 pl-3.5 text-[0.9375rem] font-semibold active:scale-95"
                onClick={() => {
                  play('tap')
                  buzz('tap')
                  set({ categories: categories.filter((item) => item !== category) })
                }}
              >
                {category} <X className="size-4 text-ink-2" />
              </button>
            </li>
          ))}
          {categories.length < CATEGORY_COUNT.max && (
            <li>
              <button
                type="button"
                className="flex min-h-12 items-center gap-1.5 rounded-2xl border border-dashed border-white/35 px-3.5 text-[0.9375rem] font-semibold text-ink-2 active:scale-95"
                onClick={() => {
                  play('tap')
                  setOpen(true)
                }}
              >
                <Plus className="size-4.25" /> Ajouter
              </button>
            </li>
          )}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-white/8 pt-4">
          {PACKS.map((pack) => (
            <button
              key={pack.nom}
              type="button"
              aria-pressed={same(pack.categories)}
              className={cx(
                'min-h-12 rounded-2xl px-3.5 text-[0.9375rem] font-semibold active:scale-95',
                same(pack.categories) ? 'bg-white/22' : 'bg-white/8 text-ink-2',
              )}
              onClick={() => {
                play('tap')
                buzz('tap')
                set({ categories: [...pack.categories] })
              }}
            >
              {pack.nom}
            </button>
          ))}
          <button
            type="button"
            className="flex min-h-12 items-center gap-1.5 rounded-2xl bg-white/8 px-3.5 text-[0.9375rem] font-semibold text-ink-2 active:scale-95"
            onClick={() => {
              play('flip')
              buzz('tap')
              set({ categories: shuffle(Math.random, CATEGORIES).slice(0, 6) })
            }}
          >
            <Shuffle className="size-4" /> Au hasard
          </button>
        </div>
      </div>

      <Fields>
        {mode === 'local' && (
          <Choice
            label="Pour écrire"
            options={[
              {
                value: 'papier',
                label: 'Du papier',
                hint: 'Chacun une feuille. Le téléphone tire la lettre, chronomètre et compte.',
              },
              {
                value: 'tour',
                label: 'Chacun son tour',
                hint: 'On se passe le téléphone, avec la même lettre pour tous.',
              },
            ]}
            value={config.paper ? 'papier' : 'tour'}
            onChange={(value) => set({ paper: value === 'papier' })}
          />
        )}
        <Choice
          label="Temps par lettre"
          options={SECONDS}
          value={config.seconds}
          onChange={(seconds) => set({ seconds })}
        />
        <Stepper
          label="Lettres à jouer"
          value={config.laps}
          min={1}
          max={10}
          onChange={(laps) => set({ laps })}
        />
        {mode === 'online' && (
          <Toggle
            label="Stop"
            hint="Le premier qui a tout rempli laisse dix secondes aux autres"
            checked={config.stop}
            onChange={(stop) => set({ stop })}
          />
        )}
        <Toggle
          label="Lettres difficiles"
          hint="K, Q, U, W, X, Y et Z entrent dans le tirage"
          checked={config.hardLetters}
          onChange={(hardLetters) => set({ hardLetters })}
        />
      </Fields>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={`Catégories, ${categories.length} sur ${CATEGORY_COUNT.max}`}
        footer={<Button onClick={() => setOpen(false)}>C’est bon</Button>}
      >
        <CategoryPicker value={categories} onChange={(next) => set({ categories: next })} />
      </Sheet>
    </div>
  )
}

function CategoryPicker({ value, onChange }: { value: string[]; onChange(next: string[]): void }) {
  const [query, setQuery] = useState('')
  const text = clean(query, 28)
  const full = value.length >= CATEGORY_COUNT.max
  const shown = CATEGORIES.filter((category) => normalize(category).includes(normalize(text)))
  const exists = [...CATEGORIES, ...value].some((item) => normalize(item) === normalize(text))

  const toggle = (category: string) => {
    play('tap')
    buzz('tap')
    if (value.includes(category)) onChange(value.filter((item) => item !== category))
    else if (!full) onChange([...value, category])
  }

  return (
    <div>
      <input
        type="text"
        value={query}
        maxLength={28}
        placeholder="Chercher, ou inventer une catégorie"
        aria-label="Chercher ou inventer une catégorie"
        autoComplete="off"
        autoCorrect="off"
        enterKeyHint="done"
        className="h-14 w-full rounded-2xl border border-white/15 bg-black/30 px-4 text-lg font-semibold placeholder:font-medium placeholder:text-ink-3 focus:border-accent focus:outline-none"
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {text && !exists && (
          <button
            type="button"
            disabled={full}
            className="flex min-h-12 items-center gap-1.5 rounded-2xl border border-dashed border-accent px-3.5 text-[0.9375rem] font-semibold disabled:opacity-35"
            onClick={() => {
              toggle(text)
              setQuery('')
            }}
          >
            <Plus className="size-4.25 text-accent" /> {text}
          </button>
        )}
        {shown.map((category) => {
          const on = value.includes(category)
          return (
            <button
              key={category}
              type="button"
              aria-pressed={on}
              disabled={!on && full}
              className={cx(
                'min-h-12 rounded-2xl border px-3.5 text-[0.9375rem] font-semibold active:scale-95 disabled:opacity-35',
                on ? 'border-accent bg-accent/22' : 'border-white/12 bg-white/5 text-ink-2',
              )}
              onClick={() => toggle(category)}
            >
              {category}
            </button>
          )
        })}
      </div>
    </div>
  )
}
