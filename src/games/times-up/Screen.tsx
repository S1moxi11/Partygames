import { AnimatePresence, motion } from 'framer-motion'
import { Check, Crown, Pause, Play as PlayIcon, SkipForward, X } from 'lucide-react'
import { useRef, useState, type CSSProperties } from 'react'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button, IconButton } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions } from '@/ui/people'
import { clock, Timer } from '@/ui/Timer'
import { useCue } from '@/ui/useCue'
import { BigWord } from '@/ui/words'
import { STAGES, type TimesUpAction, type TimesUpView } from './engine'

type Props = ScreenProps<TimesUpView, TimesUpAction>

const tint = (color: string) => ({ '--c': color }) as CSSProperties
const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`

export function Screen(props: Props) {
  const { view } = props
  switch (view.phase) {
    case 'pret':
      return <Ready key={`${view.stage}:${view.team}:${view.left}`} {...props} />
    case 'jeu':
      return <Turn {...props} />
    case 'recap':
      return <Recap {...props} />
    case 'manche':
      return <Break {...props} />
    case 'fin':
      return <End {...props} />
  }
}

/** Points de chaque équipe, manche par manche. */
function Scores({ view, detail = false }: { view: TimesUpView; detail?: boolean }) {
  const best = Math.max(...view.teams.map((team) => team.total))
  return (
    <ul className="flex flex-col gap-2">
      {view.teams.map((team, index) => (
        <li
          key={team.color}
          style={tint(team.color)}
          className={cx(
            'flex min-h-14 items-center gap-3 rounded-2xl border px-4',
            index === view.team && view.phase === 'pret'
              ? 'border-[var(--c)] bg-[color-mix(in_oklab,var(--c)_20%,transparent)]'
              : 'border-transparent bg-white/7',
          )}
        >
          <span className="size-3.5 shrink-0 rounded-full bg-[var(--c)]" />
          <span className="min-w-0 flex-1 leading-tight font-semibold">{team.name}</span>
          {view.phase === 'fin' && team.total === best && <Crown className="size-5 text-warn" />}
          {detail && (
            <span className="text-ink-3 tabular-nums">
              {team.points.slice(0, view.stage + 1).join(' + ')}
            </span>
          )}
          <span className="min-w-8 text-right text-xl font-bold tabular-nums">{team.total}</span>
        </li>
      ))}
    </ul>
  )
}

function Ready({ view, players, send }: Props) {
  const team = view.teams[view.team]!
  const speaker = team.speaker ? findPlayer(players, team.speaker) : null
  const stage = STAGES[view.stage]!
  useCue('pret', () => {
    play('turn')
    buzz('turn')
  })
  return (
    <Stage
      center
      footer={
        <Button size="lg" sound="go" icon={<PlayIcon />} onClick={() => send({ type: 'demarrer' })}>
          C’est parti
        </Button>
      }
    >
      <Title sub={stage.regle}>
        <span className="block text-lg">Manche {view.stage + 1}</span>
        {stage.nom}
      </Title>
      <div style={tint(team.color)} className="my-3 flex animate-pop flex-col items-center gap-3 text-center">
        {speaker && <Avatar player={speaker} size="xl" />}
        <p className="text-4xl leading-tight font-extrabold break-words">
          {speaker ? speaker.name : team.name}
        </p>
        <p className="text-lg text-ink-2">
          {speaker ? (
            <>
              fait deviner à l’<strong className="text-[var(--c)]">{team.name.toLowerCase()}</strong>
            </>
          ) : (
            'choisit qui fait deviner'
          )}
        </p>
      </div>
      <p className="my-4 text-center text-ink-2">
        {plural(view.left, 'carte')} à trouver, {view.seconds} secondes
      </p>
      <Scores view={view} />
    </Stage>
  )
}

function Turn({ view, now, send }: Props) {
  const team = view.teams[view.team]!
  // Sens de sortie de la carte : à droite si trouvée, à gauche si passée.
  const [direction, setDirection] = useState<1 | -1>(1)
  const locked = useRef(false)
  const paused = view.paused !== null

  const answer = (found: boolean) => {
    // Le temps de voir la carte suivante : un double appui n'en brûle pas deux.
    if (locked.current) return
    locked.current = true
    setTimeout(() => (locked.current = false), 220)
    play(found ? 'good' : 'skip')
    buzz(found ? 'good' : 'skip')
    setDirection(found ? 1 : -1)
    send({ type: found ? 'trouve' : 'passer' })
  }

  return (
    // Téléphone couché : la carte à gauche, les deux grands boutons sous le pouce droit.
    <div className="px-safe pb-safe flex min-h-0 flex-1 flex-col gap-3 pt-1 flat:grid flat:grid-cols-[minmax(0,1fr)_13rem] flat:grid-rows-[auto_auto_minmax(0,1fr)] flat:gap-y-2">
      <div className="flex items-center gap-2">
        {paused ? (
          <span className="flex-1 text-center text-xl font-bold">
            Pause, il reste {clock(Math.ceil((view.paused ?? 0) / 1000))} s
          </span>
        ) : (
          <Timer
            endsAt={view.endsAt}
            total={view.seconds}
            now={now}
            alarm={false}
            className="flex-1"
          />
        )}
        <IconButton
          label={paused ? 'Reprendre' : 'Pause'}
          onClick={() => send({ type: paused ? 'reprendre' : 'pause' })}
        >
          {paused ? <PlayIcon /> : <Pause />}
        </IconButton>
      </div>
      <div className="flex items-center justify-between px-1 font-semibold text-ink-2">
        <span>{STAGES[view.stage]!.nom}</span>
        <span style={tint(team.color)} className="text-[var(--c)]">
          {plural(view.found, 'trouvée')}
        </span>
      </div>

      <div className="relative min-h-0 flex-1">
        <AnimatePresence custom={direction} initial={false}>
          <motion.div
            key={paused ? 'pause' : view.card?.text}
            custom={direction}
            variants={{
              enter: { scale: 0.86, opacity: 0, y: 24 },
              center: { scale: 1, opacity: 1, x: 0, y: 0, rotate: 0 },
              exit: (side: number) => ({ x: side * 420, rotate: side * 16, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[2.25rem] border border-white/20 bg-[linear-gradient(165deg,var(--color-night-3),var(--color-night-2))] p-6 text-center shadow-[0_24px_60px_-30px_var(--accent)]"
          >
            {paused ? (
              <span className="text-2xl font-bold text-ink-2">Carte cachée</span>
            ) : (
              <>
                <BigWord className="text-[clamp(2.2rem,12vw,3.4rem)]! flat:text-[2.6rem]!">
                  {view.card?.text ?? ''}
                </BigWord>
                <span className="text-lg text-ink-3">{view.card?.theme}</span>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-2 gap-3 flat:col-start-2 flat:row-span-3 flat:row-start-1 flat:grid-cols-1">
        {(
          [
            { found: false, label: 'Passer', tone: '[--fill:var(--color-warn)]', Icon: SkipForward },
            { found: true, label: 'Trouvé', tone: '[--fill:var(--color-good)]', Icon: Check },
          ] as const
        ).map(({ found, label, tone, Icon }) => (
          <button
            key={label}
            type="button"
            disabled={paused}
            className={cx(
              'btn-fill flex min-h-32 flex-col items-center justify-center gap-1.5 rounded-4xl text-2xl font-extrabold flat:min-h-20',
              'transition-transform active:scale-95',
              tone,
            )}
            onClick={() => answer(found)}
          >
            <Icon className="size-9.5" strokeWidth={3} />
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

function Recap({ view, send }: Props) {
  useCue('recap', () => {
    play('alarm')
    buzz('alarm')
  })
  return (
    <Stage
      footer={
        <Button size="lg" onClick={() => send({ type: 'valider' })}>
          Valider {plural(view.found, 'point')}
        </Button>
      }
    >
      <Title sub="Une erreur ? Touche une carte pour la corriger.">
        {view.found > 1 ? `${view.found} cartes trouvées` : `${view.found} carte trouvée`}
      </Title>
      <ul className="flex flex-col gap-2">
        {view.plays.map((item, index) => (
          <li key={item.text}>
            <button
              type="button"
              aria-pressed={item.found}
              className={cx(
                'flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left text-lg font-semibold transition-colors',
                item.found ? 'bg-good/16' : 'bg-white/6 text-ink-2',
              )}
              onClick={() => {
                play('tap')
                buzz('tap')
                send({ type: 'corriger', index })
              }}
            >
              <span className="min-w-0 flex-1 break-words">{item.text}</span>
              {item.found ? (
                <Check className="shrink-0 text-good" strokeWidth={3} />
              ) : (
                <X className="shrink-0 text-warn" strokeWidth={3} />
              )}
            </button>
          </li>
        ))}
      </ul>
      {view.plays.length === 0 && (
        <p className="py-6 text-center text-ink-2">Aucune carte jouée pendant ce tour.</p>
      )}
    </Stage>
  )
}

function Break({ view, send }: Props) {
  const next = STAGES[view.stage + 1]!
  useCue('manche', () => {
    play('win')
    buzz('good')
  })
  return (
    <Stage
      center
      footer={
        <Button size="lg" onClick={() => send({ type: 'manche-suivante' })}>
          Manche suivante
        </Button>
      }
    >
      <Title sub="Toutes les cartes ont été trouvées. On les remélange.">
        Fin de la manche {view.stage + 1}
      </Title>
      <Scores view={view} detail />
      <div className="mt-6 rounded-3xl border border-accent/50 bg-accent/12 p-4 text-center">
        <h2 className="text-xl font-bold">Ensuite : {next.nom.toLowerCase()}</h2>
        <p className="mt-1 text-ink-2">{next.regle}</p>
      </div>
    </Stage>
  )
}

function End({ view, players, host, again, exit }: Props) {
  const winners = view.winners.map((index) => view.teams[index]!)
  const [winner] = winners
  useCue('fin', () => {
    play('win')
    buzz('good')
  })
  return (
    <>
      <Confetti />
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <Title sub={winners.length > 1 ? 'Impossible de vous départager.' : 'Trois manches, un trophée.'}>
          {winners.length > 1 ? 'Égalité' : `${winner?.name ?? ''} gagne`}
        </Title>
        {winners.length === 1 && winner && winner.players.length > 0 && (
          <div className="mb-6 flex flex-wrap justify-center gap-3">
            {winner.players.map((id) => (
              <Avatar key={id} player={findPlayer(players, id)} size="lg" className="animate-pop" />
            ))}
          </div>
        )}
        <SectionTitle>Points par manche</SectionTitle>
        <Scores view={view} detail />
      </Stage>
    </>
  )
}
