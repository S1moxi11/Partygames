import { ChevronLeft, ImageDown, Images, Pause, Play } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { AvatarStack } from '@/ui/Avatar'
import { Button, IconButton } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { Stage, Title } from '@/ui/layout'
import { EndActions } from '@/ui/people'
import { Reactions } from '@/ui/Reactions'
import { cardVersion, SaveSheet, type Souvenir } from '@/ui/SaveSheet'
import { Sheet } from '@/ui/Sheet'
import { useCue } from '@/ui/useCue'
import { chainCard, topCard } from './card'
import type { Page, TelephoneAction, TelephoneView } from './engine'
import { PageView } from './Pages'
import { chainOf, topDrawings } from './souvenir'
import { Work } from './Work'

type Props = ScreenProps<TelephoneView, TelephoneAction>

export function Screen(props: Props) {
  const { view } = props
  switch (view.phase) {
    case 'travail':
      return <Work key={`${view.round}:${view.step}`} {...props} />
    case 'album':
      return <Album {...props} />
    case 'fin':
      return <Gallery {...props} />
  }
}

/** Temps de lecture d'une page en défilement automatique. */
function readingTime(page: Page | undefined): number {
  if (!page) return 2_000
  return page.kind === 'texte' ? 2_200 + page.text.length * 45 : 6_800
}

/** Les chaînes défilent page par page, en même temps sur tous les écrans. */
function Album({ view, me, mode, host, players, send, live }: Props) {
  const album = view.album
  const [auto, setAuto] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const shown = album?.pages.length ?? 0
  const step = `${album?.index}:${shown}`

  useCue(step, () => {
    play(shown === 1 ? 'reveal' : 'flip')
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  })

  const next = useEffectEvent(() => send({ type: 'page', delta: 1 }))
  const pace = useEffectEvent(
    () => readingTime(album?.pages.at(-1)) + (shown === album?.length ? 1_500 : 0),
  )
  useEffect(() => {
    if (!auto) return
    const id = setTimeout(() => next(), pace())
    return () => clearTimeout(id)
  }, [auto, step])

  if (!album) return null
  const lastPage = shown === album.length
  const lastBook = album.index + 1 === album.total
  const owner = findPlayer(players, album.owner)

  return (
    <Stage
      footer={
        <>
          {mode === 'online' && <Reactions live={live} players={players} me={me} />}
          {host ? (
            <div className="flex items-center gap-2">
              <IconButton
                label="Page précédente"
                className="glass size-17!"
                disabled={album.index === 0 && shown === 1}
                onClick={() => send({ type: 'page', delta: -1 })}
              >
                <ChevronLeft />
              </IconButton>
              <Button
                size="lg"
                className="px-2!"
                sound={null}
                onClick={() => send({ type: 'page', delta: 1 })}
              >
                {!lastPage ? 'Page suivante' : lastBook ? 'Fermer l’album' : 'Chaîne suivante'}
              </Button>
              <IconButton
                label={auto ? 'Arrêter le défilement' : 'Défilement automatique'}
                aria-pressed={auto}
                className={auto ? 'size-17! bg-accent text-night!' : 'glass size-17!'}
                onClick={() => setAuto(!auto)}
              >
                {auto ? <Pause /> : <Play />}
              </IconButton>
            </div>
          ) : (
            <p className="py-2 text-center text-ink-2">L’hôte tourne les pages.</p>
          )}
        </>
      }
    >
      <Title sub={album.owner ? `Tout a commencé avec ${owner.name}.` : undefined}>
        {album.total > 1 ? `Chaîne ${album.index + 1} sur ${album.total}` : 'L’album'}
      </Title>
      <div key={album.index} className="flex flex-col gap-6">
        {album.pages.map((page, index) => (
          <div key={index} className="animate-rise">
            <PageView page={page} players={players} replay={index === shown - 1} />
          </div>
        ))}
        <div ref={end} className="h-1" />
      </div>
    </Stage>
  )
}

/** Fin de partie : toutes les chaînes restent consultables, et s'exportent en image. */
function Gallery({ view, players, host, again, exit }: Props) {
  const [open, setOpen] = useState<number | null>(null)
  const books = view.books ?? []
  const [last, setLast] = useState(0)
  const [saving, setSaving] = useState<Souvenir | null>(null)
  const top = topDrawings(view)
  const keepChain = (index: number) => {
    const chain = chainOf(view, index)
    if (chain) setSaving({ title: 'Garder la chaîne', versions: [cardVersion(chainCard(chain, players))] })
  }
  useCue('fin', () => {
    play('win')
    buzz('good')
  })
  const caption = (pages: Page[]) => {
    const texts = pages.filter((page) => page.kind === 'texte')
    return { from: texts[0]?.text, to: texts.length > 1 ? texts.at(-1)?.text : undefined }
  }
  return (
    <>
      <Confetti />
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <Title sub="Touche une chaîne pour la relire.">
          {books.length > 1 ? 'Toutes les chaînes' : 'La chaîne complète'}
        </Title>
        <ul className="flex flex-col gap-3">
          {books.map((pages, index) => {
            const { from, to } = caption(pages)
            const authors = pages.flatMap((page) => (page.by ? [findPlayer(players, page.by)] : []))
            return (
              <li key={index} className="relative">
                <button
                  type="button"
                  className="glass w-full rounded-3xl p-4 text-left transition-transform active:scale-[0.98]"
                  onClick={() => {
                    play('flip')
                    setLast(index)
                    setOpen(index)
                  }}
                >
                  <span className="block text-lg leading-snug font-bold">{from || 'Sans titre'}</span>
                  {to !== undefined && (
                    <span className="mt-1.5 block leading-snug text-ink-2">
                      est devenu <strong className="text-accent">{to || 'rien du tout'}</strong>
                    </span>
                  )}
                  <span className="mt-3 block pr-13">
                    <AvatarStack players={authors} max={7} />
                  </span>
                </button>
                <IconButton
                  label={books.length > 1 ? `Exporter la chaîne ${index + 1}` : 'Exporter la chaîne'}
                  className="absolute right-2.5 bottom-2.5"
                  onClick={() => keepChain(index)}
                >
                  <ImageDown />
                </IconButton>
              </li>
            )
          })}
        </ul>
        {books.length > 1 && top.length > 1 && (
          <Button
            tone="glass"
            className="mt-4"
            icon={<Images />}
            onClick={() =>
              setSaving({ title: 'Garder les dessins', versions: [cardVersion(topCard(top, players))] })
            }
          >
            Exporter les plus beaux dessins
          </Button>
        )}
      </Stage>
      <Sheet
        open={open !== null}
        onClose={() => setOpen(null)}
        title={books.length > 1 ? `Chaîne ${last + 1}` : 'L’album'}
        footer={
          <Button size="lg" icon={<ImageDown />} onClick={() => keepChain(last)}>
            Exporter la chaîne
          </Button>
        }
      >
        <div className="flex flex-col gap-6 pt-1">
          {(books[last] ?? []).map((page, index) => (
            <PageView key={index} page={page} players={players} />
          ))}
        </div>
      </Sheet>
      <SaveSheet souvenir={saving} onClose={() => setSaving(null)} />
    </>
  )
}
