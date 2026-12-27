import { Camera, CameraOff, Check, ImageUp, RotateCcw, Smile } from 'lucide-react'
import { useRef, useState } from 'react'
import { importPortrait, makePortrait } from '@/lib/portrait'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { cx } from '@/lib/cx'
import { toast } from '@/store/toast'
import { Button } from './Button'
import { Sheet } from './Sheet'
import { useCamera, type CameraState } from './useCamera'

const TROUBLES: Partial<Record<CameraState, string>> = {
  refus:
    'L’accès à la caméra est refusé. Autorise-la dans les réglages du navigateur, ou choisis une autre solution.',
  absente: 'Pas de caméra disponible ici. Elle a besoin d’une adresse en https.',
  panne: 'La caméra ne démarre pas. Une autre application l’utilise peut-être.',
}

interface Props {
  open: boolean
  onClose(): void
  title: string
  /** Portrait validé, prêt à être rangé. */
  onPhoto(data: string): void
  /** La personne préfère son avatar. */
  onAvatar(): void
  /** Quand plusieurs personnes attendent leur tour. */
  queue?: { left: number; onSkipAll(): void }
}

/** Appareil photo intégré : aperçu miroir, déclencheur, puis garder ou reprendre. */
export function SelfieSheet({ open, onClose, title, ...studio }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {/* Une nouvelle personne repart de la caméra, pas de la photo précédente. */}
      <Studio key={title} {...studio} />
    </Sheet>
  )
}

function Studio({ onPhoto, onAvatar, queue }: Pick<Props, 'onPhoto' | 'onAvatar' | 'queue'>) {
  const { video, state, retry } = useCamera()
  const [shot, setShot] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const trouble = TROUBLES[state]

  const shoot = () => {
    const source = video.current
    if (!source?.videoWidth) return
    play('shutter')
    buzz('good')
    try {
      setShot(makePortrait(source, source.videoWidth, source.videoHeight, { mirror: true }))
    } catch {
      toast('La photo n’a pas pu être prise')
    }
  }

  const importFile = async (file: File | undefined) => {
    if (!file) return
    try {
      setShot(await importPortrait(file))
    } catch {
      toast('Cette image ne se lit pas')
    }
  }

  const importButton = (
    <Button
      tone={trouble ? 'accent' : 'ghost'}
      size={trouble ? 'lg' : 'sm'}
      className={trouble ? '' : 'px-1! font-medium! text-ink-3!'}
      icon={<ImageUp size={trouble ? 24 : 18} />}
      onClick={() => picker.current?.click()}
    >
      Importer une photo
    </Button>
  )
  const avatarButton = (
    <Button
      tone={trouble ? 'glass' : 'ghost'}
      size={trouble ? 'md' : 'sm'}
      className={trouble ? '' : 'px-1! font-medium! text-ink-3!'}
      icon={<Smile size={trouble ? 22 : 18} />}
      onClick={onAvatar}
    >
      {trouble ? 'Choisir un avatar' : 'Avatar'}
    </Button>
  )

  return (
    <div className="flex flex-col items-center">
      <div className="relative my-2 aspect-square w-[min(100%,18rem,40vh)] shrink-0 overflow-hidden rounded-full bg-black ring-4 ring-accent">
        <video
          ref={video}
          muted
          playsInline
          autoPlay
          className={cx(
            'size-full -scale-x-100 object-cover transition-opacity duration-300',
            (state !== 'pret' || shot) && 'opacity-0',
          )}
        />
        {shot ? (
          <>
            <img src={shot} alt="Ton portrait" className="absolute inset-0 size-full object-cover" />
            <span className="blast-flash absolute inset-0 bg-white" />
          </>
        ) : (
          state !== 'pret' && (
            <span className="absolute inset-0 grid place-items-center text-ink-3">
              {trouble ? (
                <CameraOff size={54} />
              ) : (
                <span className="size-12 animate-spin rounded-full border-3 border-white/15 border-t-accent" />
              )}
            </span>
          )
        )}
      </div>
      <p role="status" className="my-3 flex min-h-12 items-center text-center text-balance text-ink-2">
        {shot ? 'On te reconnaît ?' : (trouble ?? 'Ton visage dans le rond, et souris.')}
      </p>

      {/* Hauteur constante : le panneau ne saute pas entre la prise et la validation. */}
      <div className={cx('flex w-full flex-col gap-2.5', queue && queue.left > 1 ? 'min-h-44' : 'min-h-34')}>
        {shot ? (
          <>
            <Button size="lg" icon={<Check strokeWidth={3} />} sound="good" onClick={() => onPhoto(shot)}>
              Garder cette photo
            </Button>
            <Button tone="glass" icon={<RotateCcw size={20} />} onClick={() => setShot(null)}>
              Reprendre
            </Button>
          </>
        ) : trouble ? (
          <>
            {importButton}
            {avatarButton}
            <Button tone="ghost" size="sm" onClick={retry}>
              Réessayer la caméra
            </Button>
          </>
        ) : (
          <>
            <Button size="lg" icon={<Camera />} sound={null} disabled={state !== 'pret'} onClick={shoot}>
              Prendre la photo
            </Button>
            <div className="grid grid-cols-[1.5fr_1fr] gap-1">
              {importButton}
              {avatarButton}
            </div>
          </>
        )}
        {queue && queue.left > 1 && !shot && (
          <Button
            tone="ghost"
            size="sm"
            className="-mt-1.5 font-medium! text-ink-3!"
            onClick={queue.onSkipAll}
          >
            Des avatars pour les {queue.left} restants
          </Button>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        tabIndex={-1}
        aria-label="Importer une photo"
        className="sr-only"
        onChange={(event) => {
          void importFile(event.target.files?.[0])
          // La même image doit pouvoir être choisie deux fois de suite.
          event.target.value = ''
        }}
      />
    </div>
  )
}
