import { Camera } from 'lucide-react'
import type { CSSProperties } from 'react'
import { AVATARS, COLORS, hasFace, NAME_MAX, type Profile } from '@/core/players'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { keepPhoto } from '@/store/photos'
import { Avatar } from './Avatar'
import { SelfieSheet } from './Selfie'

interface Props {
  value: Profile
  onChange(patch: Partial<Profile>): void
  /** Validation au clavier. */
  onSubmit?(): void
  autoFocus?: boolean
  /** Déjà pris par quelqu'un d'autre dans le salon. */
  taken?: readonly Pick<Profile, 'avatar' | 'color'>[]
  /** Appareil photo ouvert : l'écran parent peut aussi le réclamer. */
  camera: boolean
  onCamera(open: boolean): void
  /** Prénom de la personne, quand ce n'est pas la sienne qu'on modifie. */
  sitter?: string
}

function tap(): void {
  play('tap')
  buzz('tap')
}

/** Selfie, pseudo et couleur. L'avatar ne se choisit que si l'on refuse la photo. */
export function ProfileForm({
  value,
  onChange,
  onSubmit,
  autoFocus,
  taken = [],
  camera,
  onCamera,
  sitter,
}: Props) {
  const posed = hasFace(value)
  return (
    <>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit?.()
        }}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label={value.photo ? 'Changer la photo' : 'Prendre un selfie'}
            className="relative shrink-0 rounded-full transition-transform active:scale-95"
            onClick={() => {
              tap()
              onCamera(true)
            }}
          >
            {posed ? (
              <>
                <Avatar player={value} size="lg" />
                <span className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full bg-accent text-night ring-3 ring-night">
                  <Camera className="size-4.25" strokeWidth={2.5} />
                </span>
              </>
            ) : (
              <span className="grid size-20 place-items-center rounded-full border-2 border-dashed border-accent bg-accent/12 text-accent">
                <Camera className="size-8 animate-breathe" />
              </span>
            )}
          </button>
          <label className="min-w-0 flex-1">
            <span className="mb-1.5 block px-1 text-base font-semibold text-ink-2">Pseudo</span>
            <input
              type="text"
              value={value.name}
              maxLength={NAME_MAX}
              placeholder="Ton prénom"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="done"
              autoFocus={autoFocus}
              className="h-14 w-full rounded-2xl border border-white/15 bg-black/30 px-4 text-xl font-bold placeholder:font-medium placeholder:text-ink-3 focus:border-accent focus:outline-none"
              onChange={(event) => onChange({ name: event.target.value })}
            />
          </label>
        </div>

        <div role="radiogroup" aria-label="Couleur" className="grid grid-cols-6">
          {COLORS.map((color, index) => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={value.color === color}
              aria-label={`Couleur ${index + 1}`}
              disabled={taken.some((other) => other.color === color)}
              style={{ '--c': color } as CSSProperties}
              className="grid h-12 place-items-center rounded-full transition-transform active:scale-90 disabled:opacity-20"
              onClick={() => {
                tap()
                onChange({ color })
              }}
            >
              <span
                className={cx(
                  'size-8.5 rounded-full bg-[var(--c)]',
                  value.color === color && 'ring-3 ring-white ring-offset-3 ring-offset-night-2',
                )}
              />
            </button>
          ))}
        </div>

        {value.photo === null && (
          <div
            role="radiogroup"
            aria-label="Avatar"
            className="grid animate-rise grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-1.5"
          >
            {AVATARS.map((avatar) => (
              <button
                key={avatar}
                type="button"
                role="radio"
                aria-checked={value.avatar === avatar}
                aria-label={avatar}
                disabled={taken.some((other) => other.avatar === avatar)}
                className={cx(
                  'grid h-12 place-items-center rounded-2xl text-[1.75rem] leading-none',
                  'transition-transform active:scale-90 disabled:opacity-20',
                  value.avatar === avatar ? 'bg-white/22 ring-2 ring-white/70' : 'bg-white/6',
                )}
                onClick={() => {
                  tap()
                  onChange({ avatar })
                }}
              >
                {avatar}
              </button>
            ))}
          </div>
        )}
      </form>

      <SelfieSheet
        open={camera}
        onClose={() => onCamera(false)}
        title={sitter ? `Selfie de ${sitter}` : 'Ton selfie'}
        onPhoto={(data) => {
          onChange({ photo: keepPhoto(data) })
          onCamera(false)
        }}
        onAvatar={() => {
          onChange({ photo: null })
          onCamera(false)
        }}
      />
    </>
  )
}
