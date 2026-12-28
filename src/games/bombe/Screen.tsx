import { ArrowRight, Flame, Heart, Shuffle } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play, playTick } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Cover } from '@/ui/Cover'
import { Confetti, Explosion } from '@/ui/effects'
import { Card, SectionTitle, Stage, Title } from '@/ui/layout'
import { EndActions, ScoreBoard } from '@/ui/people'
import { useCue } from '@/ui/useCue'
import { BigWord } from '@/ui/words'
import { BombArt } from './BombArt'
import type { BombeAction, BombeView } from './engine'

type Props = ScreenProps<BombeView, BombeAction>

export function Screen(props: Props) {
  const { view } = props
  switch (view.phase) {
    case 'pret':
      return <Ready {...props} />
    case 'tic':
      return <Ticking {...props} />
    case 'boum':
      return <Boom {...props} />
    case 'fin':
      return <End {...props} />
  }
}

function Lives({ count, max }: { count: number; max: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`${count} vie${count > 1 ? 's' : ''}`}>
      {Array.from({ length: max }, (_, i) => (
        <Heart
          key={i}
          className={cx('size-3.75', i < count ? 'fill-bad text-bad' : 'text-white/20')}
          aria-hidden
        />
      ))}
    </span>
  )
}

/** La table, avec les vies de chacun et le porteur de la bombe. */
function Table({ view, players }: Props) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-3 gap-y-3.5">
      {view.seats.map((seat) => {
        const player = findPlayer(players, seat.id)
        const holding = seat.id === view.holder
        return (
          <li key={seat.id} className="flex w-19 flex-col items-center gap-1 text-center">
            <span className="relative">
              <Avatar player={player} dim={seat.lives === 0} className={holding ? 'scale-112' : ''} />
              {holding && <span className="absolute -right-2 -bottom-1 text-2xl leading-none">💣</span>}
            </span>
            <span className="line-clamp-2 w-full text-sm leading-tight font-semibold break-words">
              {player.name}
            </span>
            <Lives count={seat.lives} max={view.maxLives} />
          </li>
        )
      })}
    </ul>
  )
}

function Ready(props: Props) {
  const { view, me, mode, host, players, send } = props
  const holder = findPlayer(players, view.holder)
  const mine = me === view.holder
  return (
    <Stage
      center
      footer={
        mine || host ? (
          <Button size="lg" icon={<Flame />} sound="go" onClick={() => send({ type: 'allumer' })}>
            Allumer la mèche
          </Button>
        ) : (
          <p className="py-3 text-center text-ink-2">{holder.name} va allumer la mèche…</p>
        )
      }
    >
      <BombArt level={0} lit={false} className="mx-auto size-44 low:size-28" />
      <Title
        sub={
          mode === 'local'
            ? 'Le défi s’affiche dès que la mèche est allumée. Réponds, puis passe la bombe à ton voisin.'
            : 'Le défi s’affiche dès que la mèche est allumée.'
        }
      >
        {mine ? 'Tu commences' : `${holder.name} commence`}
      </Title>
      <Table {...props} />
    </Stage>
  )
}

/** Tic-tac local, dont le rythme suit la tension envoyée par l'hôte. */
function useTicking(level: number): void {
  const current = useRef(level)
  useEffect(() => {
    current.current = level
  }, [level])
  useEffect(() => {
    let tock = false
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      playTick(current.current, tock)
      tock = !tock
      timer = setTimeout(tick, [520, 400, 285, 185, 115][current.current] ?? 520)
    }
    tick()
    return () => clearTimeout(timer)
  }, [])
}

function Ticking({ view, me, mode, host, players, send }: Props) {
  useTicking(view.level)
  const holder = findPlayer(players, view.holder)
  const next = findPlayer(players, view.next)
  const mine = me === view.holder || mode === 'local'
  const { challenge } = view

  // Sur son propre téléphone, on sent la bombe arriver.
  useCue(`${view.passes}`, () => {
    if (mode === 'online' && me === view.holder) {
      play('turn')
      buzz('turn')
    }
  })

  return (
    <>
      {/* Tout l'écran rougit à mesure que la mèche se consume. */}
      <Cover
        aria-hidden
        className="inset-0 -z-1 transition-colors duration-700"
        style={{ background: `rgb(255 59 31 / ${view.level * 0.07})` }}
      />
      <Stage
        className="items-center text-center"
        footer={
          mine ? (
            <button
              type="button"
              className="btn-fill flex min-h-28 w-full items-center justify-center gap-3 rounded-4xl px-5 text-2xl font-extrabold transition-transform [--fill:var(--accent)] active:scale-[0.97]"
              onClick={() => {
                play('good')
                buzz('good')
                send({ type: 'passer', from: view.holder })
              }}
            >
              Passer à {next.name} <ArrowRight className="size-7.5" strokeWidth={3} />
            </button>
          ) : (
            <p className="flex min-h-20 items-center justify-center gap-3 text-lg text-ink-2">
              {me === view.next ? (
                <strong className="text-ink">Prépare-toi, c’est bientôt ton tour</strong>
              ) : (
                `${holder.name} doit répondre`
              )}
            </p>
          )
        }
      >
        <BombArt level={view.level} lit className="size-[min(13rem,28vh)] shrink-0" />
        {challenge && (
          <div key={challenge.text} className="my-3 w-full animate-pop">
            <p className="text-xl font-semibold text-ink-2">{challenge.label}</p>
            <BigWord className="mt-1 text-[2.6rem]!">{challenge.text}</BigWord>
          </div>
        )}
        <div key={view.holder} className="mt-auto flex animate-rise items-center gap-3 pt-3">
          <Avatar player={holder} size="md" />
          <span className="text-left">
            <span className="block text-ink-2">La bombe est chez</span>
            <span className="block text-xl font-bold">
              {me === view.holder ? 'toi, vite !' : holder.name}
            </span>
          </span>
        </div>
        {host && (
          <Button
            tone="ghost"
            size="sm"
            block={false}
            className="mt-2"
            icon={<Shuffle className="size-4.5" />}
            onClick={() => send({ type: 'changer' })}
          >
            Changer de défi
          </Button>
        )}
      </Stage>
    </>
  )
}

function Boom(props: Props) {
  const { view, me, host, players, send } = props
  const victim = findPlayer(players, view.holder)
  const lives = view.seats.find((seat) => seat.id === view.holder)?.lives ?? 0
  useCue(`${view.passes}:${view.holder}`, () => {
    play('boom')
    buzz('boom')
  })
  return (
    <>
      <Explosion />
      <Stage
        center
        className="animate-shake"
        footer={
          host ? (
            <Button size="lg" onClick={() => send({ type: 'continuer' })}>
              Continuer
            </Button>
          ) : (
            <p className="py-3 text-center text-ink-2">L’hôte rallume bientôt…</p>
          )
        }
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <h1 className="neon text-[4.5rem] leading-none low:text-[3.25rem]">BOUM</h1>
          <Avatar player={victim} size="xl" className="my-3 low:my-1" />
          <p className="text-2xl font-extrabold">
            {me === view.holder ? 'C’est pour toi' : `C’est pour ${victim.name}`}
          </p>
          <p className="text-lg text-ink-2">
            {lives === 0 ? 'Plus de vies, terminé.' : `Encore ${lives} vie${lives > 1 ? 's' : ''}.`}
          </p>
        </div>
        {view.dare && (
          <Card className="mt-6 text-center">
            <div className="mb-1 font-semibold text-accent">Gage</div>
            <p className="text-xl font-bold">{view.dare}</p>
          </Card>
        )}
        <div className={view.dare ? 'mt-5' : 'mt-8 low:mt-5'}>
          <Table {...props} />
        </div>
      </Stage>
    </>
  )
}

function End({ view, host, players, again, exit }: Props) {
  const winner = findPlayer(players, view.winner)
  useCue('fin', () => {
    play('win')
    buzz('good')
  })
  return (
    <>
      <Confetti />
      <Stage footer={<EndActions host={host} again={again} exit={exit} />}>
        <div className="flex flex-col items-center gap-5 pt-4 text-center">
          <Avatar player={winner} size="xl" className="animate-pop" />
          <Title sub="Dernier visage encore entier autour de la table.">{winner.name} survit</Title>
        </div>
        <SectionTitle>Parties gagnées</SectionTitle>
        <ScoreBoard players={players} scores={view.scores} gained={view.gained} unit="" />
      </Stage>
    </>
  )
}
