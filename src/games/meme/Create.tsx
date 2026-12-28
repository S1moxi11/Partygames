import { Check, ChevronLeft, ChevronRight, Pencil, RefreshCw } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { play } from '@/lib/sound'
import { useKeyboard } from '@/lib/viewport'
import { Button, IconButton } from '@/ui/Button'
import { Badge, BoardStage } from '@/ui/layout'
import { WaitingFor } from '@/ui/people'
import { Timer } from '@/ui/Timer'
import { useDeadline } from '@/ui/useDeadline'
import { useDraft } from '@/ui/useDraft'
import { WriteBox } from '@/ui/words'
import type { MemeAction, MemeView } from './engine'
import { Meme } from './Meme'
import { templateOf } from './templates'

type Props = ScreenProps<MemeView, MemeAction>

export function Create(props: Props) {
  const { view, me, mode } = props
  return me && (mode === 'local' || !view.done) ? <Write {...props} /> : <Wait {...props} />
}

export function Theme({ children }: { children: string }) {
  return (
    <>
      Thème : <strong className="text-ink">{children}</strong>
    </>
  )
}

/** Ligne du haut : l'étape, puis le chrono ou, sans chrono, le thème. */
export function Head({
  label,
  theme,
  children,
}: {
  label: string
  theme: string | null
  children?: ReactNode
}) {
  return (
    <div className="mb-2.5 flex min-h-8 items-center gap-2.5">
      <Badge>{label}</Badge>
      {children ??
        (theme && (
          <p className="min-w-0 flex-1 text-right leading-tight text-balance text-ink-2">
            <Theme>{theme}</Theme>
          </p>
        ))}
    </div>
  )
}

function Write({ view, me, mode, host, now, send }: Props) {
  const { aide, w, h, zones } = templateOf(view.template)
  const typing = useKeyboard()
  const field = useRef<HTMLTextAreaElement>(null)
  const [active, setActive] = useState(0)
  // Une ligne par zone : une légende ne contient jamais de retour à la ligne.
  const draft = useDraft(
    ['meme', me, view.round, view.turn, view.template].join('|'),
    view.texts.join('\n'),
    mode === 'online'
      ? (text) => send({ type: 'legender', texts: text.split('\n'), done: false })
      : null,
  )
  const lines = draft.value.split('\n')
  const texts = zones.map((_, i) => lines[i] ?? '')
  const empty = texts.map((line) => !line.trim())
  const zone = zones[active]!
  const text = texts[active]!
  const ready = empty.includes(false)
  const following = empty.indexOf(true, active + 1)
  const limited = view.endsAt !== null

  const change = (value: string) =>
    draft.change(texts.map((line, i) => (i === active ? value : line)).join('\n'))
  const go = (index: number, focus = typing) => {
    setActive(index)
    // Le clavier reste ouvert : on enchaîne les légendes sans y penser.
    if (focus) field.current?.focus()
  }
  const submit = () => {
    if (!ready) return
    draft.forget()
    send({ type: 'legender', texts, done: true })
  }
  useDeadline(view.endsAt, now, submit)

  const step = (label: string, index: number, icon: ReactNode) =>
    zones.length > 1 && (
      <IconButton
        label={label}
        disabled={!zones[index]}
        // Ne prend pas la main au champ : le clavier se fermerait.
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => go(index)}
      >
        {icon}
      </IconButton>
    )
  const steps = (
    <>
      {step('Légende précédente', active - 1, <ChevronLeft />)}
      <p className="flex min-w-0 flex-1 items-baseline justify-center gap-2 font-semibold">
        <span className="truncate">{zone.nom}</span>
        <span className="shrink-0 text-sm font-medium text-ink-3 tabular-nums">
          {text.length} / {zone.max}
        </span>
      </p>
      {step('Légende suivante', active + 1, <ChevronRight />)}
    </>
  )

  const above = typing ? (
    // Clavier ouvert, chaque pixel compte : l’image et le champ doivent tenir ensemble.
    <div className="-mt-1 mb-2 flex items-center">
      {steps}
      {limited && (
        <Timer
          endsAt={view.endsAt}
          total={view.seconds}
          now={now}
          shape="ring"
          className="ml-1 size-11 text-[0.5625rem]"
        />
      )}
    </div>
  ) : (
    <>
      <div className="flex items-center">
        <div className="min-w-0 flex-1">
          <Head label={`Manche ${view.turn + 1} sur ${view.rounds}`} theme={view.theme}>
            {limited && (
              <Timer endsAt={view.endsAt} total={view.seconds} now={now} className="flex-1" />
            )}
          </Head>
        </div>
        {host && mode === 'online' && view.swappable && (
          <IconButton
            label="Changer d’image"
            className="-my-2 -mr-2.5 mb-0.5"
            onClick={() => send({ type: 'passer' })}
          >
            <RefreshCw className="size-5.25" />
          </IconButton>
        )}
      </div>
      <p className="mb-2.5 text-center leading-snug text-balance text-ink-2">
        {limited && view.theme ? <Theme>{view.theme}</Theme> : aide}
      </p>
    </>
  )
  const board = (
    <div className="relative">
      <Meme template={view.template} texts={texts} />
      {zones.map((item, i) => (
        <button
          key={item.nom}
          type="button"
          aria-label={`Écrire : ${item.nom}`}
          aria-pressed={i === active}
          className={cx(
            'absolute grid place-items-center rounded-xl border-2 transition-colors',
            i === active ? 'border-accent' : empty[i] ? 'border-dashed border-white' : 'border-transparent',
            // Lisible sur une photo claire comme sur une photo sombre.
            (i === active || empty[i]) && 'shadow-[0_0_0_1px_rgb(0_0_0/0.55),inset_0_0_0_1px_rgb(0_0_0/0.55)]',
          )}
          style={{
            left: `${(item.x / w) * 100}%`,
            top: `${(item.y / h) * 100}%`,
            width: `${(item.w / w) * 100}%`,
            height: `${(item.h / h) * 100}%`,
            transform: item.tilt ? `rotate(${item.tilt}deg)` : undefined,
          }}
          onClick={() => {
            play('tap')
            go(i, true)
          }}
        >
          {empty[i] && (
            <span
              className={cx(
                'grid size-7 place-items-center rounded-full bg-black/65',
                i === active ? 'text-accent' : 'text-white',
              )}
            >
              <Pencil className="size-3.75" />
            </span>
          )}
        </button>
      ))}
    </div>
  )

  return (
    <BoardStage
      above={above}
      board={board}
      ratio={w / h}
      min="min-h-28"
      footer={
        !typing && (
          <Button size="lg" icon={<Check strokeWidth={3} />} disabled={!ready} onClick={submit}>
            Valider
          </Button>
        )
      }
    >
      {!typing && <div className="mt-1.5 mb-0.5 flex min-h-12 items-center">{steps}</div>}
      <div className={cx('shrink-0', typing && 'mt-2')}>
        <WriteBox
          ref={field}
          value={text}
          rows={2}
          maxLength={zone.max}
          placeholder="Écris ta légende"
          label={zone.nom}
          onNext={following >= 0 ? () => go(following, true) : undefined}
          onChange={change}
        />
      </div>
    </BoardStage>
  )
}

function Wait({ view, players, me, host, now, send }: Props) {
  const { w, h } = templateOf(view.template)
  return (
    <BoardStage
      ratio={w / h}
      min="min-h-44"
      above={
        <Head label={`Manche ${view.turn + 1} sur ${view.rounds}`} theme={view.theme}>
          {view.endsAt !== null && (
            <Timer endsAt={view.endsAt} total={view.seconds} now={now} className="flex-1" />
          )}
        </Head>
      }
      board={
        <div className="animate-pop">
          <Meme template={view.template} texts={view.texts} />
        </div>
      }
      footer={
        view.done && (
          <Button
            tone="ghost"
            onClick={() => send({ type: 'legender', texts: view.texts, done: false })}
          >
            Modifier mon mème
          </Button>
        )
      }
    >
      <div className="mt-5">
        <WaitingFor
          waiting={view.waiting}
          players={players}
          me={me}
          host={host}
          onForce={() => send({ type: 'force' })}
        />
      </div>
    </BoardStage>
  )
}
