import { Download, Share } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Player } from '@/core/engine'
import { findPlayer } from '@/core/players'
import { cx } from '@/lib/cx'
import { saveImage } from '@/lib/share'
import { Avatar, PlayerTag } from '@/ui/Avatar'
import { Button, IconButton } from '@/ui/Button'
import { Sheet } from '@/ui/Sheet'
import type { Meme as MemeData } from './engine'
import { Meme } from './Meme'
import { memeToFile } from './toImage'
import { NOTES } from './Vote'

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
    <figure className={cx('rounded-[28px] bg-white/7 p-2', className)}>
      <Meme template={meme.template} texts={meme.texts} className="rounded-[20px]!" />
      <figcaption className="flex items-center gap-2.5 pt-2 pl-1">
        <Avatar player={author} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg leading-tight font-bold">{author.name}</span>
          <span className="flex items-center gap-3 text-[0.9375rem] text-ink-2 tabular-nums">
            {[...NOTES].reverse().map(({ id, nom, Icon }) => (
              <span key={id} className="flex items-center gap-1">
                <Icon size={15} aria-label={nom} /> {meme.tally[id]}
              </span>
            ))}
          </span>
        </span>
        <span className="font-bold text-good tabular-nums">+{meme.points}</span>
        <IconButton label={`Enregistrer le mème de ${author.name}`} onClick={onSave}>
          <Download />
        </IconButton>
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
                <Meme template={meme.template} texts={meme.texts} className="rounded-2xl!" />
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
  const art = useRef<SVGSVGElement>(null)
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [failed, setFailed] = useState(false)

  // L'image est prête avant l'appui : iOS n'ouvre le partage que dans la foulée du geste.
  useEffect(() => {
    let url = ''
    let stale = false
    if (!art.current) return
    memeToFile(art.current, meme.template, meme.texts).then(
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
    <div className="mx-auto w-full" style={{ maxWidth: 'calc(var(--app-h) * 0.9 - 250px)' }}>
      <div className="relative">
        <Meme ref={art} template={meme.template} texts={meme.texts} />
        {/* Une vraie image par-dessus : un appui long suffit aussi pour l'enregistrer. */}
        {image && (
          <img
            src={image.url}
            alt=""
            className="absolute inset-0 size-full rounded-3xl select-auto [-webkit-touch-callout:default]"
          />
        )}
      </div>
      <Button
        size="lg"
        className="mt-4"
        icon={<Share />}
        disabled={!image}
        onClick={() => image && void saveImage(image.file)}
      >
        {failed ? 'Image indisponible' : 'Enregistrer l’image'}
      </Button>
      {failed && (
        <p className="mt-2 text-center text-ink-2">Une capture d’écran fera très bien l’affaire.</p>
      )}
    </div>
  )
}
