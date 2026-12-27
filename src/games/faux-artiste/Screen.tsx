import { Check, RotateCcw } from 'lucide-react'
import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { bakeStroke, DrawingPad, type LiveStroke } from '@/canvas/DrawingPad'
import { DrawingView } from '@/canvas/DrawingView'
import { useLiveSender, useLiveStrokes } from '@/canvas/live'
import type { Drawing } from '@/canvas/strokes'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { useKeyboard } from '@/lib/viewport'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Confetti } from '@/ui/effects'
import { Badge, BoardStage, Card, SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, ScoreBoard, WaitingFor } from '@/ui/people'
import { Peek } from '@/ui/secret'
import { Timer } from '@/ui/Timer'
import { useCue } from '@/ui/useCue'
import { useDeadline } from '@/ui/useDeadline'
import { HandVote, SecretVote, VoteBars } from '@/ui/vote'
import { BigWord, GuessForm, SecretCard } from '@/ui/words'
import type { FauxArtisteAction, FauxArtisteView } from './engine'

type Props = ScreenProps<FauxArtisteView, FauxArtisteAction>

/** Épaisseur du trait, en millièmes de la feuille. */
const INK = 12

export function Screen(props: Props) {
  const { view } = props
  switch (view.phase) {
    case 'mots':
      return <Words {...props} />
    case 'dessin':
      return <Turn key={view.turn} {...props} />
    case 'vote':
      return <Ballot {...props} />
    case 'verdict':
      return <Verdict {...props} />
    case 'chance':
      return <LastChance {...props} />
    case 'fin':
      return <End {...props} />
  }
}

function Secret({ view }: { view: FauxArtisteView }) {
  if (view.mine?.impostor) {
    return (
      <>
        <BigWord>Tu es l’imposteur</BigWord>
        <span className="mt-5 text-ink-2">Seul indice, la catégorie :</span>
        <span className="mt-1 text-2xl font-bold text-accent">{view.category}</span>
        <span className="mt-5 text-ink-2">Dessine comme si tu savais.</span>
      </>
    )
  }
  return (
    <>
      <span className="text-lg text-ink-2">{view.category}</span>
      <BigWord className="mt-2">{view.mine?.topic ?? ''}</BigWord>
      <span className="mt-5 text-ink-2">Quelqu’un autour de la table n’en sait rien.</span>
    </>
  )
}

function Words({ view, me, players, host, send }: Props) {
  if (view.mine && !view.mine.seen) {
    return (
      <SecretCard game="faux-artiste" onSeen={() => send({ type: 'vu' })}>
        <Secret view={view} />
      </SecretCard>
    )
  }
  return (
    <Stage center>
      <Title sub="Le dessin commence dès que chacun a vu sa carte.">Préparez vos doigts</Title>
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

/** Un passage sur la feuille commune. L'écran est neuf à chaque tour. */
function Turn({ view, me, mode, host, players, send, now, live }: Props) {
  const artist = findPlayer(players, view.drawing)
  const mine = mode === 'local' || me === artist.id
  const timed = view.chrono > 0
  const [draft, setDraft] = useState<Drawing>([])
  const sender = useLiveSender(live, view.turn)
  const ghost = useLiveStrokes(live, view.turn, view.drawing)

  useCue(view.turn, () => {
    if (!mine) return
    play('turn')
    buzz('turn')
  })

  /** Geste en cours, pour ne pas le perdre si le chrono tombe doigt posé. */
  const gesture = useRef<LiveStroke | null>(null)
  useDeadline(mine ? view.endsAt : null, now, () => {
    const unfinished = gesture.current && bakeStroke(gesture.current)
    send({ type: 'tracer', strokes: unfinished ? [...draft, unfinished] : draft })
  })

  // Ma propre ébauche, ou les traits que l'artiste est en train de poser.
  const pending = mine ? draft : ghost
  const sheet = useMemo(() => [...view.strokes, ...pending], [view.strokes, pending])
  const canDraw = mine && (timed || draft.length === 0)

  return (
    <BoardStage
      footer={
        mine ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              tone="glass"
              size="lg"
              className="px-3!"
              disabled={draft.length === 0}
              icon={<RotateCcw className="size-5.25" />}
              onClick={() => {
                setDraft([])
                sender.clear(0)
              }}
            >
              Refaire
            </Button>
            <Button
              size="lg"
              className="px-3!"
              disabled={draft.length === 0}
              icon={<Check strokeWidth={3} />}
              onClick={() => send({ type: 'tracer', strokes: draft })}
            >
              C’est bon
            </Button>
          </div>
        ) : (
          host && (
            <Button tone="ghost" onClick={() => send({ type: 'force' })}>
              Passer son tour
            </Button>
          )
        )
      }
      above={
        <>
          <div className="mb-3 flex items-center gap-3">
            <Avatar player={artist} />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-2xl leading-tight font-extrabold">
                {mine && mode === 'online' ? 'À toi de dessiner' : artist.name}
              </h1>
              <p className="leading-snug text-ink-2">
                {timed ? `${view.chrono} secondes de dessin` : 'Un seul trait, puis on passe'}
              </p>
            </div>
            <Badge>
              {view.turn + 1} / {view.turns}
            </Badge>
          </div>
          {timed && (
            <div className="mb-3 flex min-h-8 items-center">
              {view.endsAt === null ? (
                <p className="w-full text-center text-ink-2">Le chrono part au premier trait.</p>
              ) : (
                <Timer endsAt={view.endsAt} total={view.chrono} now={now} className="flex-1" />
              )}
            </div>
          )}
        </>
      }
      board={
        <DrawingPad
          drawing={sheet}
          color={artist.color}
          width={INK}
          enabled={canDraw}
          className={cx('transition-shadow', mine && 'ring-4 ring-[var(--c)]')}
          style={{ '--c': artist.color } as CSSProperties}
          onLive={(stroke) => {
            if (timed && gesture.current === null && draft.length === 0) send({ type: 'commencer' })
            gesture.current = stroke
            sender.draw(draft.length, stroke)
          }}
          onStroke={(stroke) => {
            gesture.current = null
            sender.commit(draft.length, stroke)
            setDraft([...draft, stroke])
          }}
        />
      }
    >
      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 side:justify-start">
        <Badge>{view.category}</Badge>
        {mode === 'online' && view.mine && (
          <Peek label="Ma carte">
            <span className="flex flex-col">
              <Secret view={view} />
            </span>
          </Peek>
        )}
      </div>
    </BoardStage>
  )
}

/** À qui est chaque couleur du dessin commun. */
function Signatures({ players }: Pick<Props, 'players'>) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1.5">
      {players.map((player) => (
        <li key={player.id} className="flex items-center gap-1.5 text-[0.9375rem] font-semibold">
          <span className="size-3.5 rounded-full" style={{ background: player.color }} />
          {player.name}
        </li>
      ))}
    </ul>
  )
}

function Ballot({ view, me, mode, host, players, send }: Props) {
  useCue('vote', () => play('turn'))
  const evidence = <DrawingView drawing={view.strokes} label="Le dessin commun" />
  if (mode === 'local' && !view.secretVote) {
    return (
      <HandVote
        title="Qui improvisait ?"
        sub="Débattez, puis pointez tous quelqu’un à trois."
        candidates={players}
        noneLabel="Pas d’accord entre vous"
        confirmLabel={([player]) => `Accuser ${player?.name ?? ''}`}
        onConfirm={([target = null]) => send({ type: 'accuser', target })}
        evidence={evidence}
      />
    )
  }
  return (
    <SecretVote
      title="Qui improvisait ?"
      sub="Débattez à voix haute, puis votez."
      mode={mode}
      players={players}
      candidates={players}
      me={me}
      canVote={me !== null}
      myVote={view.myVote}
      waiting={view.waiting}
      host={host}
      onVote={(target) => send({ type: 'vote', target })}
      onForce={() => send({ type: 'force' })}
      evidence={evidence}
      caption={<Signatures players={players} />}
    />
  )
}

function Verdict({ view, host, players, send }: Props) {
  const { accused = null, counts = {} } = view.verdict ?? {}
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  const player = findPlayer(players, accused)
  useCue('verdict', () => {
    play('reveal')
    buzz('reveal')
  })
  return (
    <Stage
      center
      footer={
        host ? (
          <Button size="lg" onClick={() => send({ type: 'continuer' })}>
            Révéler la vérité
          </Button>
        ) : (
          <p className="py-3 text-center text-ink-2">L’hôte va révéler la vérité…</p>
        )
      }
    >
      {accused ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <Avatar player={player} size="xl" className="animate-pop" />
          <Title sub="Reste à savoir si vous avez raison.">Vous accusez {player.name}</Title>
        </div>
      ) : (
        <Title sub="L’imposteur s’en frotte les mains.">Pas d’accord entre vous</Title>
      )}
      {total > 0 && (
        <Card>
          <VoteBars counts={counts} players={players} total={total} />
        </Card>
      )}
    </Stage>
  )
}

function LastChance({ view, me, mode, host, players, send }: Props) {
  const impostor = findPlayer(players, view.impostor)
  const mine = mode === 'local' || me === view.impostor
  const typing = useKeyboard()
  const { guess } = view
  useCue(guess ? 'reponse' : 'attente', () => {
    play(guess ? (guess.close ? 'good' : 'bad') : 'reveal')
  })

  if (guess) {
    return (
      <Stage
        center
        footer={
          host ? (
            <>
              <Button size="lg" onClick={() => send({ type: 'juger', correct: guess.close })}>
                Continuer
              </Button>
              <Button tone="ghost" onClick={() => send({ type: 'juger', correct: !guess.close })}>
                {guess.close ? 'Non, ce n’est pas ça' : 'Si, on accepte la réponse'}
              </Button>
            </>
          ) : (
            <p className="py-3 text-center text-ink-2">L’hôte valide la réponse…</p>
          )
        }
      >
        <p className="text-center text-lg text-ink-2">{impostor.name} propose</p>
        <BigWord className="my-4 text-center">{guess.text}</BigWord>
        <p
          className={cx(
            'animate-pop text-center text-3xl font-extrabold',
            guess.close ? 'text-good' : 'text-bad',
          )}
        >
          {guess.close ? 'C’est le sujet !' : 'Ce n’est pas le sujet.'}
        </p>
      </Stage>
    )
  }

  return (
    <Stage
      center
      footer={
        host &&
        !typing && (
          <Button tone="ghost" onClick={() => send({ type: 'force' })}>
            Pas de réponse
          </Button>
        )
      }
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <Avatar player={impostor} size="xl" className="animate-pop" />
        <Title
          sub={
            mine
              ? 'Tout n’est pas perdu : devine le sujet et tu gagnes quand même.'
              : `${impostor.name} peut encore gagner en devinant le sujet. Pas un mot !`
          }
        >
          Imposteur démasqué
        </Title>
      </div>
      {mine && (
        <GuessForm
          placeholder={`Le sujet (${view.category.toLowerCase()})`}
          maxLength={60}
          submit="Tenter ma chance"
          onSubmit={(text) => send({ type: 'deviner', text })}
        />
      )}
    </Stage>
  )
}

function End({ view, host, players, again, exit }: Props) {
  const impostor = findPlayer(players, view.impostor)
  const outcome = {
    artistes: { title: 'Les artistes gagnent', text: `${impostor.name} n’a pas trouvé le sujet.` },
    devine: { title: 'L’imposteur gagne', text: `${impostor.name} a trouvé le sujet au dernier moment.` },
    fuite: { title: 'L’imposteur s’échappe', text: `C’était ${impostor.name}, et vous n’avez rien vu.` },
  }[view.outcome ?? 'artistes']
  useCue('fin', () => {
    play('win')
    buzz('good')
  })
  return (
    <>
      <Confetti />
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <div className="flex flex-col items-center gap-3 text-center">
          <Avatar player={impostor} size="lg" className="animate-pop" />
          <Title sub={outcome.text}>{outcome.title}</Title>
        </div>
        <Card className="mb-4 text-center">
          <div className="text-ink-2">Il fallait dessiner</div>
          <BigWord className="mt-1">{view.topic ?? ''}</BigWord>
        </Card>
        <DrawingView
          drawing={view.strokes}
          replay
          className="mx-auto mb-3 max-w-[min(100%,38vh)]"
          label="Le dessin commun"
        />
        <Signatures players={players} />
        <SectionTitle>Scores</SectionTitle>
        <ScoreBoard players={players} scores={view.scores} gained={view.gained} />
      </Stage>
    </>
  )
}
