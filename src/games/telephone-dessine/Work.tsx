import { Check, Lightbulb } from 'lucide-react'
import { useRef, useState } from 'react'
import { bakeStroke, DrawingPad, type LiveStroke } from '@/canvas/DrawingPad'
import { DrawingView } from '@/canvas/DrawingView'
import { FIRST_BRUSH, Toolbar } from '@/canvas/Toolbar'
import type { Drawing } from '@/canvas/strokes'
import { pick } from '@/core/random'
import type { ScreenProps } from '@/games/types'
import { useKeyboard } from '@/lib/viewport'
import { Button } from '@/ui/Button'
import { Badge, Stage, Title } from '@/ui/layout'
import { WaitingFor } from '@/ui/people'
import { Timer } from '@/ui/Timer'
import { useDeadline } from '@/ui/useDeadline'
import { useDraft } from '@/ui/useDraft'
import { WriteBox } from '@/ui/words'
import {
  sentencesFor,
  TEXT_MAX,
  type Page,
  type TelephoneAction,
  type TelephoneView,
} from './engine'

type Props = ScreenProps<TelephoneView, TelephoneAction>

/** Une étape : écrire, dessiner ou attendre les autres. */
export function Work(props: Props) {
  const { view, me, players, host, send } = props
  const { task } = view
  if (task && !task.done) return task.kind === 'texte' ? <Write {...props} /> : <Draw {...props} />

  return (
    <Stage
      center
      footer={
        task?.done && (
          <Button tone="ghost" onClick={() => send({ type: 'retoucher' })}>
            Reprendre mon travail
          </Button>
        )
      }
    >
      <Title sub={`Étape ${view.step + 1} sur ${view.steps}`}>
        {task ? 'C’est dans la boîte' : 'Ça travaille…'}
      </Title>
      <WaitingFor
        waiting={view.waiting}
        players={players}
        me={me}
        host={host}
        onForce={() => send({ type: 'force' })}
      />
    </Stage>
  )
}

function Head({ view, now }: Pick<Props, 'view' | 'now'>) {
  return (
    <div className="mb-3 flex min-h-8 items-center gap-3">
      <Badge>
        Étape {view.step + 1} sur {view.steps}
      </Badge>
      <Timer endsAt={view.endsAt} total={view.task?.limit ?? 60} now={now} className="flex-1" />
    </div>
  )
}

/** Empreinte de la page reçue : deux parties différentes ne se mélangent pas. */
function pageMark(page: Page | null): string {
  if (!page) return 'depart'
  return page.kind === 'texte' ? page.text : `${page.art.length}:${page.art[0]?.d.slice(0, 16) ?? ''}`
}

function draftId({ view, me }: Props): string {
  return ['telephone', me, view.round, view.step, pageMark(view.task?.previous ?? null)].join('|')
}

function Write(props: Props) {
  const { view, mode, send, now } = props
  const previous = view.task?.previous ?? null
  const art = previous?.kind === 'dessin' ? previous.art : null
  const typing = useKeyboard()
  const draft = useDraft(
    draftId(props),
    '',
    mode === 'online' ? (text) => send({ type: 'brouillon', text }) : null,
  )
  const submit = () => {
    draft.forget()
    send({ type: 'rendre', text: draft.value })
  }
  useDeadline(view.endsAt, now, submit)

  return (
    <Stage
      footer={
        !typing && (
          <Button
            size="lg"
            icon={<Check strokeWidth={3} />}
            disabled={!draft.value.trim()}
            onClick={submit}
          >
            Terminé
          </Button>
        )
      }
    >
      <Head view={view} now={now} />
      <h1 className="mb-3 text-center text-2xl font-extrabold">
        {art
          ? 'Décris ce dessin'
          : view.ambiance === 'hot'
            ? 'Écris une phrase osée'
            : 'Écris une phrase absurde'}
      </h1>
      {art && (
        <DrawingView
          drawing={art}
          className="mx-auto mb-4 max-w-[max(8rem,min(42vh,calc(var(--app-h)-21rem)))]"
          label="Dessin à décrire"
        />
      )}
      <WriteBox
        value={draft.value}
        maxLength={TEXT_MAX}
        placeholder={
          art
            ? 'Ce que tu vois, en une phrase'
            : view.ambiance === 'hot'
              ? 'Une licorne coincée dans un jacuzzi'
              : 'Un pingouin négocie son crédit immobilier'
        }
        label={art ? 'Description du dessin' : 'Phrase de départ'}
        onChange={draft.change}
      />
      <div className="mt-2 flex min-h-12 items-center justify-between px-1 text-ink-3">
        {art ? (
          <span />
        ) : (
          <Button
            tone="ghost"
            size="sm"
            block={false}
            className="-ml-3"
            icon={<Lightbulb size={20} />}
            onClick={() => draft.change(pick(Math.random, sentencesFor(view.ambiance)))}
          >
            Une idée ?
          </Button>
        )}
        <span className="tabular-nums">
          {draft.value.length} / {TEXT_MAX}
        </span>
      </div>
    </Stage>
  )
}

const BLANK: Drawing = []

function Draw(props: Props) {
  const { view, mode, send, now } = props
  const previous = view.task?.previous ?? null
  const text = previous?.kind === 'texte' ? previous.text : ''
  const [brush, setBrush] = useState(FIRST_BRUSH)
  const draft = useDraft(
    draftId(props),
    BLANK,
    mode === 'online' ? (art) => send({ type: 'brouillon', art }) : null,
  )
  const gesture = useRef<LiveStroke | null>(null)
  const submit = () => {
    const unfinished = gesture.current && bakeStroke(gesture.current)
    draft.forget()
    send({ type: 'rendre', art: unfinished ? [...draft.value, unfinished] : draft.value })
  }
  useDeadline(view.endsAt, now, submit)

  return (
    <Stage
      className="gap-3"
      footer={
        <Button
          size="lg"
          icon={<Check strokeWidth={3} />}
          disabled={draft.value.length === 0}
          onClick={submit}
        >
          Terminé
        </Button>
      }
    >
      <div>
        <Head view={view} now={now} />
        <p className="text-center text-[1.35rem] leading-snug font-extrabold break-words">
          {text || 'Personne n’a rien écrit : dessine ce que tu veux'}
        </p>
      </div>
      <DrawingPad
        drawing={draft.value}
        color={brush.color}
        width={brush.width}
        enabled
        className="mx-auto max-w-[max(16rem,calc(var(--app-h)-27.5rem))]"
        onLive={(stroke) => (gesture.current = stroke)}
        onStroke={(stroke) => {
          gesture.current = null
          draft.change([...draft.value, stroke])
        }}
      />
      <Toolbar
        brush={brush}
        onBrush={setBrush}
        canUndo={draft.value.length > 0}
        onUndo={() => draft.change(draft.value.slice(0, -1))}
        onClear={() => draft.change([])}
      />
    </Stage>
  )
}
