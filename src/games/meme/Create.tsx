import { Check, ChevronLeft, ChevronRight, Lightbulb, RefreshCw } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import data from '@/data/meme.json'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { play } from '@/lib/sound'
import { useKeyboard } from '@/lib/viewport'
import { Button, IconButton } from '@/ui/Button'
import { Badge, Stage } from '@/ui/layout'
import { WaitingFor } from '@/ui/people'
import { Timer } from '@/ui/Timer'
import { useDeadline } from '@/ui/useDeadline'
import { useDraft } from '@/ui/useDraft'
import { WriteBox } from '@/ui/words'
import type { MemeAction, MemeView } from './engine'
import { Meme } from './Meme'
import { SIZE, templateOf, type Zone } from './templates'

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

/** Côté du dessin : la largeur de l'écran, ou ce que laissent `room` pixels d'interface. */
export function Frame({
  room,
  className,
  children,
}: {
  room: number
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cx('relative mx-auto aspect-square w-full shrink-0', className)}
      style={{ maxWidth: `calc(var(--app-h) - var(--safe-top) - var(--safe-bottom) - ${room}px)` }}
    >
      {children}
    </div>
  )
}

/** Une idée au hasard, à la bonne longueur, différente de celles affichées. */
function inspire(zone: Zone, texts: readonly string[]): string {
  const pool = data[`${zone.idee}s`].filter(
    (text) => text.length <= zone.max && !texts.includes(text),
  )
  return pool[Math.floor(Math.random() * pool.length)]!
}

function Write({ view, me, mode, host, now, send }: Props) {
  const { aide, zones } = templateOf(view.template)
  const typing = useKeyboard()
  const field = useRef<HTMLTextAreaElement>(null)
  const [active, setActive] = useState(0)
  // Dernière idée proposée, qu'une autre peut remplacer sans rien faire perdre.
  const [idea, setIdea] = useState('')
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
    setIdea('')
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
      <p className="min-w-0 flex-1 truncate text-center font-semibold">
        {zone.nom}
        <span className="ml-2 text-sm font-medium text-ink-3 tabular-nums">
          {text.length} / {zone.max}
        </span>
      </p>
      {step('Légende suivante', active + 1, <ChevronRight />)}
    </>
  )

  return (
    <Stage
      footer={
        !typing && (
          <div className="flex gap-2.5">
            <Button
              tone="glass"
              size="lg"
              block={false}
              aria-label="Une idée ?"
              icon={<Lightbulb />}
              // Une idée ne remplace jamais ce que tu as écrit toi-même.
              disabled={text !== '' && text !== idea}
              onClick={() => {
                const next = inspire(zone, texts)
                setIdea(next)
                change(next)
              }}
            />
            <Button size="lg" icon={<Check strokeWidth={3} />} disabled={!ready} onClick={submit}>
              Valider
            </Button>
          </div>
        )
      }
    >
      {typing ? (
        // Clavier ouvert, chaque pixel compte : le dessin et le champ doivent tenir ensemble.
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
                <RefreshCw size={21} />
              </IconButton>
            )}
          </div>
          <p className="mb-2.5 text-center leading-snug text-balance text-ink-2">
            {limited && view.theme ? <Theme>{view.theme}</Theme> : aide}
          </p>
        </>
      )}
      <Frame room={typing ? 234 : limited && view.theme ? 398 : 420}>
        <Meme template={view.template} texts={texts} />
        {zones.map((item, i) => (
          <button
            key={item.nom}
            type="button"
            aria-label={`Écrire : ${item.nom}`}
            aria-pressed={i === active}
            className={cx(
              'absolute grid place-items-center overflow-hidden rounded-xl border-2 px-1 text-center text-[0.8125rem] leading-tight font-bold transition-colors',
              i === active ? 'border-accent' : 'border-transparent',
              empty[i] && !item.defaut && 'bg-black/50 text-white',
              empty[i] && !item.defaut && i !== active && 'border-dashed border-white/60',
            )}
            style={{
              left: `${(item.x / SIZE) * 100}%`,
              top: `${(item.y / SIZE) * 100}%`,
              width: `${(item.w / SIZE) * 100}%`,
              height: `${(item.h / SIZE) * 100}%`,
              transform: item.tilt ? `rotate(${item.tilt}deg)` : undefined,
            }}
            onClick={() => {
              play('tap')
              go(i, true)
            }}
          >
            {empty[i] && !item.defaut && item.nom}
          </button>
        ))}
      </Frame>
      {!typing && <div className="mt-1.5 mb-0.5 flex min-h-12 items-center">{steps}</div>}
      <div className={cx('shrink-0', typing && 'mt-2')}>
        <WriteBox
          ref={field}
          value={text}
          rows={2}
          maxLength={zone.max}
          placeholder={zone.defaut ?? 'Écris ta légende'}
          label={zone.nom}
          onNext={following >= 0 ? () => go(following, true) : undefined}
          onChange={change}
        />
      </div>
    </Stage>
  )
}

function Wait({ view, players, me, host, now, send }: Props) {
  return (
    <Stage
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
      <Head label={`Manche ${view.turn + 1} sur ${view.rounds}`} theme={view.theme}>
        {view.endsAt !== null && (
          <Timer endsAt={view.endsAt} total={view.seconds} now={now} className="flex-1" />
        )}
      </Head>
      <Frame room={350} className="mb-6 animate-pop">
        <Meme template={view.template} texts={view.texts} />
      </Frame>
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
