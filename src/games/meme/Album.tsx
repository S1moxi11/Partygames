import { Download, Share } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import type { Player } from '@/core/engine'
import { findPlayer } from '@/core/players'
import { cx } from '@/lib/cx'
import { saveImage } from '@/lib/share'
import { Avatar, PlayerTag } from '@/ui/Avatar'
import { Button, IconButton } from '@/ui/Button'
import { Sheet } from '@/ui/Sheet'
import type { Meme as MemeData } from './engine'
import { Meme } from './Meme'
import { templateOf } from './templates'
import { memeToFile } from './toImage'
import { NOTES } from './Vote'

/** Format de la photo, transmis aux classes qui bornent sa taille. */
const ratioOf = ({ template }: MemeData): CSSProperties => {
  const { w, h } = templateOf(template)
  return { '--ratio': w / h } as CSSProperties
}

/** Un mème signé, avec ses votes. */
export function MemeCard({
  meme,
  players,
  onSave,
  className,
}: {
  meme: MemeData
  players: Player[]
  onSave(): void
  className?: string
}) {
  const author = findPlayer(players, meme.author)
  return (
    <figure
      style={ratioOf(meme)}
      className={cx(
        '@container rounded-[1.75rem] bg-white/7 p-2 flat:mx-auto flat:w-full flat:max-w-[max(16rem,(var(--pane-h)-3.5rem)*var(--ratio))]',
        className,
      )}
    >
      <Meme template={meme.template} texts={meme.texts} className="rounded-[1.25rem]!" />
      {/* Sur une carte étroite, les votes passent sous le nom, qui garde toute la largeur. */}
      <figcaption className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 pt-2 pl-1 @min-[17rem]:grid-cols-[auto_minmax(0,1fr)_auto_auto]">
        <Avatar player={author} size="sm" className="@min-[17rem]:row-span-2" />
        <span className="truncate text-lg leading-tight font-bold">{author.name}</span>
        <span className="text-right font-bold text-good tabular-nums @min-[17rem]:row-span-2">
          +{meme.points}
        </span>
        <span className="col-span-2 flex items-center gap-3 text-[0.9375rem] text-ink-2 tabular-nums @min-[17rem]:col-span-1 @min-[17rem]:col-start-2 @min-[17rem]:row-start-2">
          {[...NOTES].reverse().map(({ id, nom, Icon }) => (
            <span key={id} className="flex items-center gap-1">
              <Icon className="size-3.75" aria-label={nom} /> {meme.tally[id]}
            </span>
          ))}
        </span>
        <span className="flex justify-end @min-[17rem]:col-start-4 @min-[17rem]:row-span-2 @min-[17rem]:row-start-1">
          <IconButton label={`Enregistrer le mème de ${author.name}`} onClick={onSave}>
            <Download />
          </IconButton>
        </span>
      </figcaption>
    </figure>
  )
}

/** Vignettes de toute la partie : on touche pour agrandir et enregistrer. */
export function Thumbnails({
  memes,
  players,
  onOpen,
}: {
  memes: MemeData[]
  players: Player[]
  onOpen(meme: MemeData): void
}) {
  const [all, setAll] = useState(false)
  const shown = all ? memes : memes.slice(0, 8)
  return (
    <>
      <ul className="grid grid-cols-2 gap-x-2.5 gap-y-4">
        {shown.map((meme, index) => {
          const author = findPlayer(players, meme.author)
          return (
            <li key={`${meme.template}-${meme.author}-${index}`}>
              <button
                type="button"
                aria-label={`Ouvrir le mème de ${author.name}`}
                className="flex w-full flex-col items-center gap-2 transition-transform active:scale-96"
                onClick={() => onOpen(meme)}
              >
                <span className="grid aspect-square w-full place-items-center">
                  <Meme template={meme.template} texts={meme.texts} boxed className="rounded-2xl!" />
                </span>
                <PlayerTag player={author} />
              </button>
            </li>
          )
        })}
      </ul>
      {!all && memes.length > shown.length && (
        <Button tone="ghost" size="sm" className="mt-2" onClick={() => setAll(true)}>
          Voir les {memes.length} mèmes
        </Button>
      )}
    </>
  )
}

/** Aperçu en grand et enregistrement. */
export function SaveSheet({ meme, onClose }: { meme: MemeData | null; onClose(): void }) {
  // Le mème reste affiché pendant que le panneau redescend.
  const [last, setLast] = useState(meme)
  if (meme && meme !== last) setLast(meme)
  return (
    <Sheet open={meme !== null} onClose={onClose} title="Garder ce mème">
      {last && <Export meme={last} />}
    </Sheet>
  )
}

function Export({ meme }: { meme: MemeData }) {
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [failed, setFailed] = useState(false)

  // L'image est prête avant l'appui : iOS n'ouvre le partage que dans la foulée du geste.
  useEffect(() => {
    let url = ''
    let stale = false
    memeToFile(meme.template, meme.texts).then(
      (file) => {
        if (stale) return
        url = URL.createObjectURL(file)
        setImage({ file, url })
      },
      () => !stale && setFailed(true),
    )
    return () => {
      stale = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [meme])

  return (
    <div
      style={ratioOf(meme)}
      className="flex flex-col gap-4 flat:flex-row flat:items-center flat:gap-5"
    >
      <div className="relative mx-auto w-full max-w-[calc((var(--app-h)*0.9-var(--bar-h)-16rem)*var(--ratio))] flat:w-[calc((var(--app-h)*0.9-var(--bar-h)-6.5rem)*var(--ratio))] flat:max-w-[60%] flat:shrink-0">
        <Meme template={meme.template} texts={meme.texts} />
        {/* Une vraie image par-dessus : un appui long suffit aussi pour l'enregistrer. */}
        {image && (
          <img
            src={image.url}
            alt=""
            className="absolute inset-0 size-full rounded-3xl select-auto [-webkit-touch-callout:default]"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <Button
          size="lg"
          icon={<Share />}
          disabled={!image}
          onClick={() => image && void saveImage(image.file)}
        >
          {failed ? 'Image indisponible' : 'Enregistrer l’image'}
        </Button>
        {failed && (
          <p className="mt-2 text-center text-ink-2">
            Une capture d’écran fera très bien l’affaire.
          </p>
        )}
      </div>
    </div>
  )
}
