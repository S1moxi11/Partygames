import { ChevronRight, Meh, Minus, Plus, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useState, type CSSProperties, type ReactNode } from 'react'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Button, IconButton } from '@/ui/Button'
import { Badge, BoardStage } from '@/ui/layout'
import { Timer } from '@/ui/Timer'
import { useCue } from '@/ui/useCue'
import { Head, Theme } from './Create'
import type { MemeAction, MemeView, Note } from './engine'
import { Meme } from './Meme'
import { templateOf } from './templates'

type Props = ScreenProps<MemeView, MemeAction>

export const NOTES: { id: Note; nom: string; color: string; Icon: typeof Meh }[] = [
  { id: 'down', nom: 'Nul', color: 'var(--color-bad)', Icon: ThumbsDown },
  { id: 'meh', nom: 'Bof', color: 'var(--color-warn)', Icon: Meh },
  { id: 'up', nom: 'Génial', color: 'var(--color-good)', Icon: ThumbsUp },
]

/** Format de la photo, pour lui donner la bonne place. */
const ratioOf = (view: MemeView): number => {
  const { w, h } = templateOf(view.template)
  return w / h
}

/** Un mème après l'autre, sans nom d'auteur. */
export function Vote(props: Props) {
  const { view, mode, now, me, send } = props
  const meme = view.meme!
  useCue(`${view.turn}:${meme.index}`, () => play('flip'))
  if (mode === 'local') return <Count key={meme.index} {...props} />
  return (
    <BoardStage
      above={
        <Head label={`Mème ${meme.index + 1} sur ${meme.total}`} theme={null}>
          {/* Tous les votes sont là : le mème suivant arrive, inutile de sonner la fin. */}
          {meme.votes < meme.voters && (
            <Timer
              endsAt={view.endsAt}
              total={view.seconds}
              now={now}
              alarm={false}
              className="flex-1"
            />
          )}
        </Head>
      }
      board={<Picture view={view} />}
      ratio={ratioOf(view)}
      min="min-h-44"
    >
      {view.theme && (
        <p className="mt-3 text-center leading-snug text-balance text-ink-2">
          <Theme>{view.theme}</Theme>
        </p>
      )}
      {meme.mine ? (
        <div className="mt-4 flex animate-fade flex-col items-center gap-2 text-center">
          <Badge className="bg-accent/20! text-ink!">Ton mème</Badge>
          <p className="max-w-[28ch] text-lg text-balance">
            Tu ne votes pas pour toi. Garde ton sérieux, personne ne sait que c’est le tien.
          </p>
        </div>
      ) : (
        me && (
          <div role="group" aria-label="Ton avis" className="mt-4 grid grid-cols-3 gap-2.5">
            {NOTES.map(({ id, nom, color, Icon }) => {
              const on = meme.note === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  style={{ '--c': color } as CSSProperties}
                  className={cx(
                    'flex min-h-22 flex-col items-center justify-center gap-1.5 rounded-3xl border-2 text-lg font-bold transition-[transform,background-color,opacity] active:scale-92',
                    on
                      ? 'border-[var(--c)] bg-[color-mix(in_oklab,var(--c)_30%,transparent)]'
                      : 'border-transparent bg-white/9',
                    meme.note && !on && 'opacity-45',
                  )}
                  onClick={() => {
                    // Le même son pour tous : l'oreille ne doit pas trahir un vote.
                    play('tap')
                    buzz('tap')
                    send({ type: 'noter', meme: meme.index, note: id })
                  }}
                >
                  <Icon className="size-7.5 text-[var(--c)]" />
                  {nom}
                </button>
              )
            })}
          </div>
        )
      )}
      {/* Un simple compte : nommer les retardataires dévoilerait l'auteur. */}
      <p role="status" className="mt-4 text-center text-ink-2 tabular-nums">
        {meme.votes} {meme.votes > 1 ? 'votes' : 'vote'} sur {meme.voters}
      </p>
    </BoardStage>
  )
}

function Picture({ view }: { view: MemeView }) {
  return (
    <div key={view.meme!.index} className="animate-pop">
      <Meme template={view.template} texts={view.meme!.texts} />
    </div>
  )
}

/** 1 téléphone : on montre le mème à la ronde, puis on compte les mains. */
function Count({ view, send }: Props) {
  const meme = view.meme!
  const [up, setUp] = useState(0)
  const [down, setDown] = useState(0)
  const left = meme.voters - up - down
  return (
    <BoardStage
      above={<Head label={`Mème ${meme.index + 1} sur ${meme.total}`} theme={view.theme} />}
      board={<Picture view={view} />}
      ratio={ratioOf(view)}
      min="min-h-44"
      footer={
        <Button
          size="lg"
          icon={<ChevronRight />}
          onClick={() => send({ type: 'compter', meme: meme.index, up, down })}
        >
          {meme.index + 1 < meme.total ? 'Mème suivant' : 'Voir le podium'}
        </Button>
      }
    >
      <p className="mt-3 mb-2 text-center text-balance text-ink-2">
        À trois, chacun lève, couche ou baisse son pouce. L’auteur s’abstient, l’air de rien.
      </p>
      <Hands label="Pouces levés" value={up} left={left} onChange={setUp}>
        <ThumbsUp className="text-good" />
      </Hands>
      <Hands label="Pouces baissés" value={down} left={left} onChange={setDown}>
        <ThumbsDown className="text-bad" />
      </Hands>
    </BoardStage>
  )
}

function Hands({
  label,
  value,
  left,
  onChange,
  children,
}: {
  label: string
  value: number
  left: number
  onChange(value: number): void
  children: ReactNode
}) {
  return (
    <div role="group" aria-label={label} className="flex min-h-14 items-center gap-3">
      {children}
      <span className="flex-1 font-semibold">{label}</span>
      <IconButton label="Moins" disabled={value === 0} onClick={() => onChange(value - 1)}>
        <Minus />
      </IconButton>
      <output className="w-8 text-center text-2xl font-bold tabular-nums">{value}</output>
      <IconButton label="Plus" disabled={left === 0} onClick={() => onChange(value + 1)}>
        <Plus />
      </IconButton>
    </div>
  )
}
