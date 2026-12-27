import { ChevronLeft, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { findPlayer, listNames } from '@/core/players'
import { startsWithLetter } from '@/core/text'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { useKeyboard } from '@/lib/viewport'
import { Avatar } from '@/ui/Avatar'
import { Button, IconButton } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { Badge, SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, ScoreBoard, WaitingFor } from '@/ui/people'
import { Timer } from '@/ui/Timer'
import { useCue } from '@/ui/useCue'
import { ANSWER_MAX, SPIN, type PetitBacAction, type PetitBacView, type SheetLine } from './engine'

type Props = ScreenProps<PetitBacView, PetitBacAction>

export function Screen(props: Props) {
  const { view, mode } = props
  switch (view.phase) {
    case 'lettre':
      return <Draw key={view.lap} {...props} />
    case 'ecriture':
      if (view.paper) return <Paper {...props} />
      return view.mine && !view.mine.done ? <Write key={view.lap} {...props} /> : <Done {...props} />
    case 'correction':
      return <Review key={view.category} {...props} />
    case 'points':
      return <Points {...props} />
    case 'fin':
      return <End {...props} mode={mode} />
  }
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const FLIPS = 26

/** Lettre visible à un instant du tirage : elle défile, ralentit et s'arrête. */
function letterAt(target: string, progress: number): string {
  if (progress >= 1) return target
  const eased = 1 - (1 - Math.max(0, progress)) ** 2.6
  const left = FLIPS - Math.floor(eased * FLIPS)
  const end = ALPHABET.indexOf(target)
  return ALPHABET[(((end - left) % 26) + 26) % 26]!
}

function Draw({ view, mode, host, now, send }: Props) {
  const read = useEffectEvent(() => 1 - ((view.endsAt ?? 0) - now()) / SPIN)
  const [progress, setProgress] = useState(0)
  const letter = letterAt(view.letter, progress)
  const landed = progress >= 1

  useEffect(() => {
    let frame = 0
    const step = () => {
      const value = Math.min(1, read())
      setProgress(value)
      if (value < 1) frame = requestAnimationFrame(step)
    }
    step()
    return () => cancelAnimationFrame(frame)
  }, [view.endsAt])

  useEffect(() => {
    if (!landed) {
      play('letter')
      return
    }
    play('reveal')
    buzz('reveal')
  }, [letter, landed])

  return (
    <Stage
      center
      footer={
        mode === 'local' &&
        host && (
          <Button size="lg" disabled={!landed} sound="go" onClick={() => send({ type: 'partir' })}>
            C’est parti
          </Button>
        )
      }
    >
      <p className="text-center font-semibold text-ink-2">
        Lettre {view.lap} sur {view.laps}
      </p>
      <div
        role="status"
        aria-label={landed ? `Lettre ${view.letter}` : 'Tirage de la lettre'}
        className={cx(
          'neon mx-auto my-6 grid size-60 place-items-center rounded-[48px] border-2 text-[10rem] leading-none',
          landed ? 'animate-pop border-accent bg-accent/15' : 'border-white/15 bg-black/25',
        )}
      >
        {letter}
      </div>
      <ul className="flex flex-wrap justify-center gap-2">
        {view.categories.map((category) => (
          <li key={category}>
            <Badge className="h-8! text-base!">{category}</Badge>
          </li>
        ))}
      </ul>
    </Stage>
  )
}

function Letter({ children }: { children: string }) {
  return (
    <span className="neon grid size-15 shrink-0 place-items-center rounded-2xl border border-accent/60 bg-accent/12 text-[2.6rem] leading-none">
      {children}
    </span>
  )
}

function Write({ view, players, me, mode, now, send }: Props) {
  const [answers, setAnswers] = useState(() => view.mine?.answers ?? view.categories.map(() => ''))
  const form = useRef<HTMLFormElement>(null)
  const pushed = useRef(0)
  const filled = answers.every((answer) => answer.trim() !== '')
  const typing = useKeyboard()
  const submit = () => send({ type: 'rendre', answers })
  const expire = useEffectEvent(submit)
  const share = useEffectEvent(() => {
    pushed.current = Date.now()
    send({ type: 'brouillon', answers })
  })
  const read = useEffectEvent(now)

  // Copie régulière chez l'hôte : rien ne se perd si le téléphone s'éteint.
  useEffect(() => {
    if (mode === 'local') return
    const wait = Math.max(250, 1_200 - (Date.now() - pushed.current))
    const id = setTimeout(() => share(), wait)
    return () => clearTimeout(id)
  }, [answers, mode])

  useEffect(() => {
    if (view.endsAt === null) return
    const id = setTimeout(() => expire(), Math.max(0, view.endsAt - read()))
    return () => clearTimeout(id)
  }, [view.endsAt])

  // Ni le clavier qui s'ouvre ni le bouton qui revient ne doivent masquer la case en cours.
  useEffect(() => {
    const field = document.activeElement
    if (typing && form.current?.contains(field)) field?.scrollIntoView({ block: 'center' })
  }, [typing, filled])

  useCue(view.stoppedBy ?? 'libre', () => {
    if (!view.stoppedBy) return
    play('alarm')
    buzz('alarm')
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-safe flex shrink-0 items-center gap-3 pt-1 pb-3">
        <Letter>{view.letter}</Letter>
        <Timer endsAt={view.endsAt} total={view.seconds} now={now} className="flex-1" />
      </div>
      {view.stoppedBy && view.stoppedBy !== me && (
        <p
          role="alert"
          className="mx-4 mb-2 animate-shake rounded-2xl bg-warn/20 px-4 py-2 text-center font-bold text-warn"
        >
          {findPlayer(players, view.stoppedBy).name} a tout rempli. Dix secondes !
        </p>
      )}
      <Stage
        // Clavier ouvert, la place va aux cases ; le bouton revient dès que tout est rempli.
        footer={
          (!typing || filled) && (
            <Button size="lg" onClick={submit}>
              {filled && view.canStop && !view.stoppedBy && mode === 'online'
                ? 'Stop ! J’ai tout'
                : 'J’ai fini'}
            </Button>
          )
        }
      >
        <form
          ref={form}
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            // « Suivant » au clavier : on saute à la prochaine case vide.
            const inputs = [...(form.current?.querySelectorAll('input') ?? [])]
            const from = inputs.indexOf(document.activeElement as HTMLInputElement)
            const order = [...inputs.slice(from + 1), ...inputs.slice(0, from + 1)]
            const next = order.find((input) => input.value.trim() === '')
            if (next) next.focus()
            else (document.activeElement as HTMLElement | null)?.blur()
          }}
        >
          {view.categories.map((category, index) => {
            const answer = answers[index] ?? ''
            const wrong = answer.trim() !== '' && !startsWithLetter(answer, view.letter)
            return (
              <label key={category} className="block">
                <span className="mb-1 flex justify-between px-1 font-semibold text-ink-2">
                  {category}
                  {wrong && <span className="text-warn">Pas un {view.letter} ?</span>}
                </span>
                <input
                  type="text"
                  value={answer}
                  maxLength={ANSWER_MAX}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="sentences"
                  spellCheck={false}
                  enterKeyHint="next"
                  className={cx(
                    'h-14 w-full rounded-2xl border bg-black/30 px-4 text-xl font-bold focus:border-accent focus:outline-none',
                    answer.trim() ? 'border-accent/50' : 'border-white/15',
                  )}
                  onChange={(event) =>
                    setAnswers(answers.map((item, i) => (i === index ? event.target.value : item)))
                  }
                />
              </label>
            )
          })}
          <button type="submit" className="sr-only" tabIndex={-1}>
            Suivant
          </button>
        </form>
      </Stage>
    </div>
  )
}

function Done({ view, me, players, host, now, send }: Props) {
  return (
    <Stage center>
      <div className="mb-6 flex items-center justify-center gap-3">
        <Letter>{view.letter}</Letter>
        <Timer endsAt={view.endsAt} total={view.seconds} now={now} className="w-40" />
      </div>
      <Title>{me ? 'Copie rendue' : 'Ça écrit…'}</Title>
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

/** Mode papier : le téléphone au milieu de la table affiche lettre et chrono. */
function Paper({ view, now, send }: Props) {
  return (
    <Stage
      footer={
        <Button size="lg" onClick={() => send({ type: 'finir' })}>
          Stop, on corrige
        </Button>
      }
    >
      <div className="flex items-center justify-center gap-6">
        <span className="neon text-[8.5rem] leading-none">{view.letter}</span>
        <Timer
          endsAt={view.endsAt}
          total={view.seconds}
          now={now}
          shape="ring"
          className="size-36 text-xl"
        />
      </div>
      <ol className="mt-5 flex flex-col gap-2">
        {view.categories.map((category, index) => (
          <li
            key={category}
            className="flex min-h-14 items-center gap-4 rounded-2xl bg-white/7 px-4 text-xl font-bold"
          >
            <span className="text-ink-3">{index + 1}</span>
            {category}
          </li>
        ))}
      </ol>
    </Stage>
  )
}

function Review(props: Props) {
  const { view, host, send } = props
  const last = view.category === view.categories.length - 1
  useCue(view.category, () => play('flip'))
  return (
    <Stage
      footer={
        host ? (
          <div className="flex gap-2">
            <IconButton
              label="Catégorie précédente"
              className="glass size-17!"
              disabled={view.category === 0}
              onClick={() => send({ type: 'categorie', delta: -1 })}
            >
              <ChevronLeft />
            </IconButton>
            <Button size="lg" onClick={() => send({ type: 'categorie', delta: 1 })}>
              {last ? 'Compter les points' : 'Catégorie suivante'}
            </Button>
          </div>
        ) : (
          <p className="py-3 text-center text-balance text-ink-2">
            Juge les réponses des autres, l’hôte tourne la page.
          </p>
        )
      }
    >
      <div className="mb-4 flex items-center gap-3">
        <Letter>{view.letter}</Letter>
        <div className="min-w-0">
          <p className="text-ink-2">
            Catégorie {view.category + 1} sur {view.categories.length}
          </p>
          <h1 className="text-2xl leading-tight font-extrabold break-words">
            {view.categories[view.category]}
          </h1>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {(view.sheet ?? []).map((line) =>
          view.paper ? (
            <PaperLine key={line.player} line={line} {...props} />
          ) : (
            <AnswerLine key={line.player} line={line} {...props} />
          ),
        )}
      </ul>
    </Stage>
  )
}

function AnswerLine({ line, players, me, mode, send }: Props & { line: SheetLine }) {
  const player = findPlayer(players, line.player)
  const mine = line.player === me
  const canJudge = line.answer !== '' && (me !== null || mode === 'local')
  const thumb = (ok: boolean) => {
    const active = line.mine === ok
    const count = ok ? line.ups : line.downs
    const Icon = ok ? ThumbsUp : ThumbsDown
    return (
      <button
        type="button"
        aria-pressed={active}
        aria-label={ok ? `Accepter la réponse de ${player.name}` : `Refuser la réponse de ${player.name}`}
        disabled={!canJudge}
        className={cx(
          'relative grid size-12 place-items-center rounded-2xl transition-transform active:scale-90 disabled:opacity-20',
          active ? (ok ? 'bg-good text-night' : 'bg-bad text-night') : 'bg-white/8 text-ink-2',
        )}
        onClick={() => {
          play(ok ? 'good' : 'skip')
          buzz('tap')
          send({ type: 'juger', player: line.player, ok })
        }}
      >
        <Icon size={21} />
        {count > 0 && mode === 'online' && (
          <span className="absolute -top-1.5 -right-1.5 grid h-5.5 min-w-5.5 place-items-center rounded-full bg-night-3 px-1.5 text-xs font-bold text-ink ring-1 ring-white/25">
            {count}/{line.needed}
          </span>
        )}
      </button>
    )
  }
  return (
    <li
      className={cx(
        'flex min-h-17 items-center gap-2.5 rounded-2xl px-3 py-2 transition-colors',
        line.valid ? 'bg-good/12' : 'bg-white/6',
      )}
    >
      <Avatar player={player} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm text-ink-2">{player.name}</div>
        <div
          className={cx(
            'text-lg leading-tight font-bold break-words',
            !line.valid && line.answer && 'text-ink-3 line-through',
            !line.answer && 'font-medium text-ink-3',
          )}
        >
          {line.answer || 'Rien'}
        </div>
      </div>
      <span
        className={cx('w-7 text-center text-xl font-bold', line.points > 0 ? 'text-good' : 'text-ink-3')}
      >
        {line.points}
      </span>
      {mine ? (
        <span className="flex w-26.5 shrink-0 flex-col items-center gap-1 text-sm text-ink-3">
          <Badge>Ta réponse</Badge>
          {line.ups + line.downs > 0 && (
            <span className="flex items-center gap-1 font-semibold">
              <ThumbsUp size={14} aria-label="Pour" /> {line.ups}
              <ThumbsDown size={14} aria-label="Contre" className="ml-1.5" /> {line.downs}
            </span>
          )}
        </span>
      ) : (
        <>
          {thumb(true)}
          {thumb(false)}
        </>
      )}
    </li>
  )
}

const MARKS = [
  { points: 0, label: 'Raté' },
  { points: 1, label: 'Doublon' },
  { points: 2, label: 'Unique' },
] as const

function PaperLine({ line, players, send }: Props & { line: SheetLine }) {
  const player = findPlayer(players, line.player)
  return (
    <li className="rounded-2xl bg-white/7 p-2.5">
      <div className="mb-2 flex items-center gap-2.5 px-1">
        <Avatar player={player} size="xs" />
        <span className="flex-1 truncate font-semibold">{player.name}</span>
      </div>
      <div role="radiogroup" aria-label={`Points de ${player.name}`} className="grid grid-cols-3 gap-1.5">
        {MARKS.map(({ points, label }) => {
          const on = line.points === points
          return (
            <button
              key={points}
              type="button"
              role="radio"
              aria-checked={on}
              className={cx(
                'min-h-12 rounded-xl text-base font-bold transition-colors',
                !on && 'bg-black/25 text-ink-2',
                on && (points === 0 ? 'bg-white/25' : 'bg-good text-night'),
              )}
              onClick={() => {
                play(points > 0 ? 'good' : 'tap')
                buzz('tap')
                send({ type: 'noter', player: line.player, points })
              }}
            >
              {label} {points > 0 && `+${points}`}
            </button>
          )
        })}
      </div>
    </li>
  )
}

function Points({ view, host, players, send }: Props) {
  const last = view.lap >= view.laps
  useCue(`points:${view.lap}`, () => {
    play('good')
    buzz('good')
  })
  return (
    <Stage
      footer={
        host ? (
          <Button size="lg" onClick={() => send({ type: 'suite' })}>
            {last ? 'Voir le podium' : 'Lettre suivante'}
          </Button>
        ) : (
          <p className="py-3 text-center text-ink-2">L’hôte passe à la suite…</p>
        )
      }
    >
      <Title sub={`Lettre ${view.lap} sur ${view.laps}`}>Les points du {view.letter}</Title>
      <ScoreBoard players={players} scores={view.scores} gained={view.gained} />
    </Stage>
  )
}

function End({ view, host, players, again, exit }: Props) {
  const best = Math.max(0, ...Object.values(view.scores))
  const winners = players.filter((player) => best > 0 && view.scores[player.id] === best)
  useCue('fin', () => {
    play('win')
    buzz('good')
  })
  return (
    <>
      <Confetti />
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <div className="mb-3 flex flex-wrap justify-center gap-3">
          {winners.map((player) => (
            <Avatar key={player.id} player={player} size="xl" className="animate-pop" />
          ))}
        </div>
        <Title sub={best > 0 ? `${best} points et un vocabulaire suspect.` : 'Zéro partout. Il fallait oser.'}>
          {winners.length > 0
            ? `${listNames(winners.map((player) => player.name))} ${winners.length > 1 ? 'gagnent' : 'gagne'}`
            : 'Match nul'}
        </Title>
        <SectionTitle>Scores</SectionTitle>
        <ScoreBoard players={players} scores={view.scores} />
      </Stage>
    </>
  )
}
