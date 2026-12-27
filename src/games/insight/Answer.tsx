import { Check, SkipForward } from 'lucide-react'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { useKeyboard } from '@/lib/viewport'
import { Button } from '@/ui/Button'
import { Stage } from '@/ui/layout'
import { PlayerPicker, WaitingFor } from '@/ui/people'
import { useDeadline } from '@/ui/useDeadline'
import { useDraft } from '@/ui/useDraft'
import { WriteBox } from '@/ui/words'
import { ANSWER_MAX, type InsightAction, type InsightView } from './engine'
import { Head } from './Head'

type Props = ScreenProps<InsightView, InsightAction>

/** Chacun écrit, ou vote, sur son écran. */
export function Answer(props: Props) {
  const { view, mode } = props
  if (view.question.format === 'qui') return <Ballot {...props} />
  if (view.active && (!view.done || mode === 'local')) return <Write {...props} />
  return <Wait {...props} />
}

/** L'hôte peut écarter une question qui tombe mal. */
export function SkipQuestion({ send }: Pick<Props, 'send'>) {
  return (
    <Button
      tone="ghost"
      size="sm"
      icon={<SkipForward className="size-4.5" />}
      onClick={() => send({ type: 'passer' })}
    >
      Passer cette question
    </Button>
  )
}

function Write(props: Props) {
  const { view, players, me, mode, host, now, send } = props
  const { format, target } = view.question
  const subject = findPlayer(players, target)
  const typing = useKeyboard()
  const draft = useDraft(
    ['insight', me, view.round, view.index, view.question.text].join('|'),
    view.answer,
    mode === 'online' ? (text) => send({ type: 'ecrire', text, done: false }) : null,
  )
  const submit = () => {
    if (!draft.value.trim()) return
    draft.forget()
    send({ type: 'ecrire', text: draft.value, done: true })
  }
  useDeadline(view.endsAt, now, submit)

  const [advice, placeholder] =
    format === 'auteurs'
      ? ['Réponds franchement, les autres devront reconnaître ta réponse.', 'Ta réponse']
      : format === 'portrait'
        ? [`C’est anonyme. ${subject.name} choisira sa réponse préférée.`, 'Ce que tu en penses']
        : me === target
          ? ['La question est pour toi. Réponds franchement, les autres parient dessus.', 'Ta réponse']
          : [`Que va répondre ${subject.name} ? Écris ton pari.`, `La réponse de ${subject.name}`]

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
            Valider
          </Button>
        )
      }
    >
      <Head view={view} players={players} now={now} small={typing} />
      <p className={cx('mb-3 text-ink-2', typing && 'low:hidden')}>{advice}</p>
      <WriteBox
        value={draft.value}
        maxLength={ANSWER_MAX}
        placeholder={placeholder}
        label={placeholder}
        rows={2}
        onChange={draft.change}
      />
      <p className="mt-2 mb-2 px-1 text-right text-ink-3 tabular-nums">
        {draft.value.length} / {ANSWER_MAX}
      </p>
      {host && !typing && mode === 'online' && <SkipQuestion send={send} />}
    </Stage>
  )
}

function Wait({ view, players, me, host, now, send }: Props) {
  const { format, target } = view.question
  const subject = findPlayer(players, target)
  const muse = format === 'portrait' && me === target
  return (
    <Stage
      footer={
        view.done && (
          <Button
            tone="ghost"
            onClick={() => send({ type: 'ecrire', text: view.answer, done: false })}
          >
            Modifier ma réponse
          </Button>
        )
      }
    >
      <Head view={view} players={players} now={now} />
      {view.done ? (
        <p className="mb-6 animate-pop rounded-3xl bg-white/8 px-5 py-4 text-center text-xl font-bold break-words">
          {view.answer}
        </p>
      ) : (
        <p className="mb-6 text-center text-balance text-ink-2">
          {muse
            ? 'On écrit sur toi. Tu choisiras ta réponse préférée, sans savoir de qui elle vient.'
            : `Les réponses sur ${format === 'portrait' ? subject.name : 'la question'} arrivent.`}
        </p>
      )}
      <WaitingFor
        waiting={view.waiting}
        players={muse ? players.filter(({ id }) => id !== me) : players}
        me={me}
        host={host}
        onForce={() => send({ type: 'force' })}
      />
      {host && <div className="mt-4">{!view.done && <SkipQuestion send={send} />}</div>}
    </Stage>
  )
}

function Ballot({ view, players, me, host, now, send }: Props) {
  return (
    <Stage>
      <Head view={view} players={players} now={now} />
      {me && (
        <PlayerPicker
          players={players}
          selected={view.vote ? [view.vote] : []}
          onPick={(target) => send({ type: 'voter', target })}
        />
      )}
      {(view.vote || !me) && (
        <div className="mt-6 animate-fade">
          <WaitingFor
            waiting={view.waiting}
            players={players}
            me={me}
            host={host}
            onForce={() => send({ type: 'force' })}
            label="On attend le vote de"
          />
        </div>
      )}
      {host && <div className="mt-3"><SkipQuestion send={send} /></div>}
    </Stage>
  )
}
