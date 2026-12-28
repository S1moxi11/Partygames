import { Download, Share } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { ratioOf, renderCard, type Card } from '@/lib/exportCard'
import { canShareFile, saveImage } from '@/lib/share'
import { Button } from './Button'
import { Choice } from './fields'
import { Spinner } from './layout'
import { Sheet } from './Sheet'

export interface Version {
  label: string
  /** Largeur divisée par hauteur, pour réserver la place avant que l'image arrive. */
  ratio: number
  make(): Promise<File>
}

/** Une image à garder, sous une ou plusieurs présentations. */
export interface Souvenir {
  title: string
  versions: readonly [Version, ...Version[]]
}

export const cardVersion = (card: Card): Version => ({
  label: 'Carte',
  ratio: ratioOf(card.shape),
  make: () => renderCard(card),
})

interface Props {
  souvenir: Souvenir | null
  onClose(): void
}

/** Aperçu en grand, puis partage ou téléchargement. Commun à tous les jeux. */
export function SaveSheet({ souvenir, onClose }: Props) {
  // L'image reste affichée pendant que le panneau redescend.
  const [last, setLast] = useState(souvenir)
  if (souvenir && souvenir !== last) setLast(souvenir)
  return (
    <Sheet open={souvenir !== null} onClose={onClose} title={last?.title ?? ''}>
      {last && <Preview souvenir={last} />}
    </Sheet>
  )
}

interface Ready {
  version: Version
  file: File
  url: string
}

function Preview({ souvenir: { versions } }: { souvenir: Souvenir }) {
  const [picked, setPicked] = useState(0)
  const [ready, setReady] = useState<Ready | null>(null)
  const [failed, setFailed] = useState<Version | null>(null)
  const version = versions[picked] ?? versions[0]
  const image = ready?.version === version ? ready : null
  const broken = failed === version

  // L'image est prête avant l'appui : iOS n'ouvre le partage que dans la foulée du geste.
  useEffect(() => {
    let url = ''
    let stale = false
    version.make().then(
      (file) => {
        if (stale) return
        url = URL.createObjectURL(file)
        setReady({ version, file, url })
      },
      (error: unknown) => {
        console.warn('Image souvenir impossible', error)
        if (!stale) setFailed(version)
      },
    )
    return () => {
      stale = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [version])

  const shares = image !== null && canShareFile(image.file)
  return (
    <div
      style={
        {
          '--ratio': version.ratio,
          // Tout ce que le panneau montre d'autre que l'image.
          '--around': versions.length > 1 ? '21rem' : '18rem',
        } as CSSProperties
      }
      className="flex flex-col gap-4 flat:flex-row flat:items-center flat:gap-5"
    >
      <div className="mx-auto grid aspect-(--ratio) w-full max-w-[calc((var(--app-h)*0.9-var(--bar-h)-var(--around))*var(--ratio))] place-items-center overflow-hidden rounded-3xl bg-white/7 flat:w-[calc((var(--app-h)*0.9-var(--bar-h)-6.5rem)*var(--ratio))] flat:max-w-[60%] flat:shrink-0">
        {image ? (
          // Une vraie image : un appui long suffit aussi pour l'enregistrer.
          <img
            src={image.url}
            alt="Aperçu du souvenir"
            className="size-full animate-fade object-contain select-auto [-webkit-touch-callout:default]"
          />
        ) : (
          !broken && <Spinner label="Préparation de l’image…" />
        )}
        {broken && (
          <p className="px-6 text-center text-ink-2">
            Ce téléphone n’a pas pu fabriquer l’image. Une capture d’écran fera très bien l’affaire.
          </p>
        )}
      </div>
      <div className="min-w-0 flex-1">
        {versions.length > 1 && (
          <div className="-mt-2 mb-1">
            <Choice<number>
              label="Présentation"
              options={versions.map(({ label }, value) => ({ value, label }))}
              value={picked}
              onChange={setPicked}
            />
          </div>
        )}
        <Button
          size="lg"
          icon={shares ? <Share /> : <Download />}
          disabled={!image}
          onClick={() => image && void saveImage(image.file)}
        >
          {broken ? 'Image indisponible' : shares ? 'Partager ou enregistrer' : 'Enregistrer l’image'}
        </Button>
        {image && (
          <p className="mt-2 hidden text-center text-[0.9375rem] text-ink-3 pointer-coarse:block">
            Un appui long sur l’image marche aussi.
          </p>
        )}
      </div>
    </div>
  )
}
