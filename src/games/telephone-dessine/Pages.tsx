import { DrawingView } from '@/canvas/DrawingView'
import type { Player } from '@/core/engine'
import { findPlayer } from '@/core/players'
import { Avatar } from '@/ui/Avatar'
import type { Page } from './engine'

const CHANCE = { avatar: '🎲', color: '#7c8798' }

/** Une page d'album : bulle de texte ou dessin, avec son auteur. */
export function PageView({
  page,
  players,
  replay,
}: {
  page: Page
  players: Player[]
  replay?: boolean
}) {
  const author = page.by ? findPlayer(players, page.by) : null
  return (
    <figure className="w-full">
      <figcaption className="mb-2 flex items-center gap-2 font-semibold text-ink-2">
        <Avatar player={author ?? CHANCE} size="xs" />
        {author ? author.name : 'Le hasard'}
        <span className="text-ink-3">{page.kind === 'texte' ? 'écrit' : 'dessine'}</span>
      </figcaption>
      {page.kind === 'texte' ? (
        <blockquote className="rounded-3xl rounded-tl-lg border border-accent/45 bg-accent/12 px-5 py-4 text-[1.45rem] leading-snug font-bold break-words">
          {page.text || <span className="text-ink-3">(silence gêné)</span>}
        </blockquote>
      ) : (
        <DrawingView
          drawing={page.art}
          replay={replay}
          className="flat:mx-auto flat:max-w-(--pane-h)"
          label={`Dessin de ${author?.name ?? 'personne'}`}
        />
      )}
    </figure>
  )
}
