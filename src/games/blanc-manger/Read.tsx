import { Crown, Dices } from 'lucide-react'
import { useEffect, useState } from 'react'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Button } from '@/ui/Button'
import { Stage } from '@/ui/layout'
import { useCue } from '@/ui/useCue'
import { Back, BlueCard, Texts, WHITE } from './cards'
import { holesOf, type CocoAction, type CocoView } from './engine'
import { Head } from './Head'

type Props = ScreenProps<CocoView, CocoAction>

/** Au-delà, l'hôte peut trancher à la place d'un Maître distrait. */
const PATIENCE = 25_000

/** Les réponses se retournent une à une, sur tous les téléphones à la fois. */
export function Read({ view, players, me, mode, host, now, send }: Props) {
  const { answers, focus } = view
  const master = findPlayer(players, view.master)
  const reads = mode === 'local' || me === view.master
  const left = answers.filter(({ cards }) => cards === null).length
  const pairs = holesOf(view.blue) > 1
  const [impatient, setImpatient] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => setImpatient(true), PATIENCE)
    return () => {
      clearTimeout(id)
      setImpatient(false)
    }
  }, [focus])
  useCue(focus ?? 'debut', () => {
    if (focus !== null) play('flip')
    else if (reads) {
      play('turn')
      buzz('turn')
    }
  })

  return (
    <Stage
      footer={
        reads ? (
          <Button
            size="lg"
            icon={<Crown />}
            sound={null}
            disabled={left > 0 || focus === null}
            onClick={() => focus !== null && send({ type: 'couronner', index: focus })}
          >
            {left > 0
              ? `Encore ${left} ${left > 1 ? 'réponses' : 'réponse'} à lire`
              : 'C’est la plus drôle !'}
          </Button>
        ) : (
          <>
            <p role="status" className="py-2.5 text-center text-ink-2">
              {master.name} {left > 0 ? 'lit les réponses…' : 'choisit la plus drôle…'}
            </p>
            {host && impatient && (
              <Button tone="glass" size="sm" icon={<Dices />} onClick={() => send({ type: 'force' })}>
                Laisser le sort trancher
              </Button>
            )}
          </>
        )
      }
    >
      <Head view={view} players={players} now={now} />
      <div className="sticky top-3 z-10 mb-3">
        <BlueCard
          key={focus}
          text={view.blue}
          cards={focus === null ? [] : (answers[focus]?.cards ?? [])}
          className="animate-pop"
        />
      </div>
      {reads && (
        <p className="mb-3 text-center text-balance text-ink-2">
          {left > 0
            ? 'Retourne une carte, puis lis la phrase entière à voix haute.'
            : 'Touche une carte pour la relire, puis couronne ta préférée.'}
        </p>
      )}
      <ul className={cx('grid gap-2.5', !pairs && 'grid-cols-2')}>
        {answers.map(({ cards }, index) => (
          <li key={index} className="flex">
            <button
              type="button"
              disabled={!reads}
              aria-pressed={focus === index}
              aria-label={cards ? undefined : `Retourner la réponse ${index + 1}`}
              className={cx(
                'relative flex w-full rounded-[1.25rem] transition-[transform,box-shadow] enabled:active:scale-96',
                focus === index && 'ring-4 ring-[#5b93ff]',
              )}
              onClick={() => {
                buzz('tap')
                send({ type: 'lire', index })
              }}
            >
              {cards ? (
                <span className={cx(WHITE, 'animate-pop justify-start!')}>
                  <Texts cards={cards} />
                </span>
              ) : (
                <span className={cx('block w-full', pairs ? 'h-20' : 'h-24')}>
                  <Back />
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </Stage>
  )
}
