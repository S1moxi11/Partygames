import { Crosshair, Radar, Skull, Zap } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react'
import type { Player, PlayerId } from '@/core/engine'
import { findPlayer, listNames } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Avatar } from '@/ui/Avatar'
import { Button } from '@/ui/Button'
import { Stage } from '@/ui/layout'
import { Timer } from '@/ui/Timer'
import type { NavalAction, NavalView, ShotView } from './engine'
import { cellName, cellsOf } from './geometry'
import { GRID } from './Placement'
import { describeShots } from './report'
import { cellStyle, Echo, Hull, Marks, Scope, Sea } from './Sea'

type Props = ScreenProps<NavalView, NavalAction>

/** Délai entre deux impacts d'une même salve. */
const PACE = 260

interface LiveAim {
  k: 'viseur'
  cell: number
  radar: boolean
}

const isAim = (data: unknown): data is LiveAim =>
  typeof data === 'object' && data !== null && (data as LiveAim).k === 'viseur'

/** Sons et vibrations des derniers impacts, dans l'ordre où ils tombent. */
function useImpacts(view: NavalView, me: PlayerId | null, pace: number): void {
  const heard = useRef<string | null>(null)
  const key = `${view.lastN}:${view.last.length}`
  const sound = useEffectEvent((shot: ShotView) => {
    const sunk = shot.hits.some((hit) => hit.sunk > 0)
    if (shot.by === null) play('thunder')
    if (sunk) play('boom')
    else if (shot.hits.length > 0) play('hit')
    else if (shot.by !== null) play('splash')
    const mine = shot.hits.some((hit) => hit.player === me)
    if (mine) buzz('boom')
    else if (shot.by === me) buzz(shot.hits.length > 0 ? 'good' : 'tap')
  })
  const fresh = useEffectEvent((): ShotView[] => {
    const [turn, count] = (heard.current ?? key).split(':').map(Number)
    // Rien à rejouer en arrivant sur l'écran.
    if (heard.current === null || heard.current === key) return []
    return turn === view.lastN ? view.last.slice(count) : view.last
  })

  useEffect(() => {
    const ids = fresh().map((shot, i) => setTimeout(() => sound(shot), i * pace))
    heard.current = key
    return () => ids.forEach(clearTimeout)
  }, [key, pace])
}

export function Battle(props: Props) {
  const { view, me, mode, host, players, now, send, live } = props
  const { size, phase, marks, mine } = view
  const [target, setTarget] = useState<number | null>(null)
  const [radar, setRadar] = useState(false)
  const [seen, setSeen] = useState<(LiveAim & { from: PlayerId; n: number }) | null>(null)

  const shooting = me !== null && phase === 'tir' && view.shooter === me
  const aiming = me !== null && phase === 'visee' && mine !== null && !mine.out
  const scanning = radar && view.canRadar
  // On peut viser d'avance ; une case frappée entre-temps n'est plus une cible.
  const aim = target !== null && (scanning || !(target in marks)) ? target : null
  const locked = view.myAim
  const done = locked !== null && locked.cell === aim && locked.radar === scanning
  const salvo = phase === 'bilan' && view.shooter === null
  useImpacts(view, me, view.tempo === 'salve' ? PACE : 160)

  // ─── Viseur en direct ───
  const receive = useEffectEvent((data: unknown, from: PlayerId) => {
    if (isAim(data) && Number.isInteger(data.cell) && data.cell >= 0 && data.cell < size * size) {
      setSeen({ ...data, from, n: view.n })
    }
  })
  useEffect(() => live.subscribe((data, from) => receive(data, from)), [live])
  const share = useEffectEvent(() => {
    if (shooting && aim !== null) live.send({ k: 'viseur', cell: aim, radar: scanning } satisfies LiveAim)
  })
  useEffect(() => share(), [aim, scanning, shooting])
  const watched =
    seen && !shooting && phase === 'tir' && seen.from === view.shooter && seen.n === view.n ? seen : null

  // ─── Tir ───
  const fire = () => {
    if (aim === null) return
    send({ type: scanning ? 'radar' : 'tirer', cell: aim })
    if (scanning) {
      play('sonar')
      setRadar(false)
    }
    if (phase === 'tir') setTarget(null)
  }
  const expire = useEffectEvent(() => {
    // Temps écoulé : la case visée part toute seule, l'hôte tire au sort sinon.
    if ((shooting || aiming) && !done) fire()
  })
  const clock = useEffectEvent(now)
  useEffect(() => {
    if (view.endsAt === null || phase === 'bilan') return
    const id = setTimeout(() => expire(), Math.max(0, view.endsAt - clock()))
    return () => clearTimeout(id)
  }, [view.endsAt, phase])

  const point = (cell: number) => {
    if (cell === target) return
    setTarget(cell)
    buzz('tap')
  }
  const steer = (key: string) => {
    if (key === ' ' || key === 'Enter') return fire()
    const from = target ?? Math.floor((size * size) / 2)
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size, ArrowDown: size }[key] ?? 0
    const next = from + step
    const sameRow = Math.abs(step) === size || Math.floor(next / size) === Math.floor(from / size)
    if (next >= 0 && next < size * size && sameRow) setTarget(next)
  }

  const own = mine ? new Set(mine.ships.flatMap((ship) => cellsOf(ship, size))) : new Set<number>()
  const risky = aim !== null && !scanning && own.has(aim)
  const playing = mine !== null && !mine.out
  const color = (id: PlayerId | null) => (id ? findPlayer(players, id).color : 'var(--accent)')

  return (
    <Stage footer={<Command {...props} {...{ aim, risky, done, radar: scanning, fire }} onRadar={setRadar} />}>
      <Header view={view} me={me} players={players} now={now} />
      <Sea
        size={size}
        label={aim === null ? 'La mer. Choisis une case.' : `Viseur en ${cellName(aim, size)}`}
        onPoint={playing && phase !== 'bilan' ? point : undefined}
        onKey={playing && phase !== 'bilan' ? steer : undefined}
        className={GRID}
        overlay={
          salvo &&
          view.last.map(({ by, cell }, index) => {
            const twins = view.last.slice(0, index).filter((shot) => shot.cell === cell).length
            return (
              by && (
                <span
                  key={by}
                  className="absolute"
                  style={{ ...cellStyle(cell, size), translate: `${twins * 55 - 50}% -110%` }}
                >
                  <span className="block animate-pop" style={{ animationDelay: `${index * PACE}ms` }}>
                    <Avatar player={findPlayer(players, by)} size="xs" className="shadow-lg shadow-black" />
                  </span>
                </span>
              )
            )
          })
        }
      >
        {view.fleets
          ? Object.entries(view.fleets).flatMap(([id, ships]) =>
              ships.map((ship, index) => (
                <Hull key={`${id}:${index}`} ship={ship} size={size} color={color(id)} />
              )),
            )
          : mine?.ships.map((ship, index) => (
              <Hull key={index} ship={ship} size={size} color={color(me)} />
            ))}
        {view.wrecks.map((ship) => (
          <Hull key={`${ship.player}:${ship.at}`} ship={ship} size={size} color={color(ship.player)} wreck />
        ))}
        {view.radar && <Echo {...view.radar} size={size} />}
        <Marks
          marks={marks}
          last={view.last}
          size={size}
          players={players}
          pace={view.tempo === 'salve' ? PACE : 0}
        />
        {watched && (
          <Scope cell={watched.cell} radar={watched.radar} size={size} color={color(watched.from)} faint />
        )}
        {locked && !done && (
          <Scope cell={locked.cell} radar={locked.radar} size={size} color="#8a93a8" faint />
        )}
        {aim !== null && playing && phase !== 'bilan' && (
          <Scope
            cell={aim}
            radar={scanning}
            size={size}
            color={risky ? '#ffb020' : scanning ? '#7dffb2' : color(me)}
            faint={!shooting && !aiming}
          />
        )}
      </Sea>
      <div className="my-2.5 flex flex-col gap-2.5">
        <Crew view={view} players={players} />
        {/* Les résultats passent devant, le temps de les lire. */}
        <div className={cx(phase === 'bilan' && 'order-first')}>
          <Report view={view} players={players} />
        </div>
      </div>
      {host && mode === 'online' && phase === 'visee' && <Impatient key={view.n} {...props} />}
    </Stage>
  )
}

function Header({ view, me, players, now }: Pick<Props, 'view' | 'me' | 'players' | 'now'>) {
  const { phase, shooter, left, mine } = view
  const active = shooter ? findPlayer(players, shooter) : null
  const myTurn = active !== null && active.id === me
  const title =
    phase === 'bilan'
      ? active
        ? myTurn
          ? 'Ton tour est fini'
          : `Tour de ${active.name}`
        : `Salve ${view.n}`
      : active
        ? myTurn
          ? 'À toi de tirer'
          : `${active.name} vise…`
        : `Salve ${view.n}`
  const sub =
    phase === 'visee'
      ? mine && !mine.out
        ? 'Vise, tout partira ensemble'
        : 'Les survivants visent'
      : phase === 'tir' && myTurn && left > 1
        ? `${left} obus à tirer`
        : view.bolts > 0
          ? 'La tempête gronde'
          : null
  return (
    <div className="mb-2 flex min-h-14 items-center gap-3">
      {active && <Avatar player={active} />}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl leading-tight font-extrabold">{title}</h1>
        {sub && <p className="text-base leading-snug text-ink-2">{sub}</p>}
      </div>
      {view.bolts > 0 && (
        <span className="grid size-10 shrink-0 animate-breathe place-items-center rounded-full bg-[#fff04d]/16 text-[#fff04d]">
          <Zap size={21} className="fill-current" aria-label="Tempête" />
        </span>
      )}
      {phase !== 'bilan' && (
        <Timer
          endsAt={view.endsAt}
          total={view.seconds}
          now={now}
          shape="ring"
          alarm={false}
          className="size-13 text-sm"
        />
      )}
    </div>
  )
}

interface CommandProps extends Props {
  aim: number | null
  risky: boolean
  done: boolean
  radar: boolean
  fire(): void
  onRadar(on: boolean): void
}

/** Bas de l'écran : tirer, sonder, ou patienter. */
function Command({ view, me, mode, host, players, send, aim, risky, done, radar, fire, onRadar }: CommandProps) {
  const { phase, mine, size } = view
  const waiting = view.waiting.filter((id) => id !== me).map((id) => findPlayer(players, id).name)

  if (phase === 'bilan') {
    const over = view.crew.filter(({ out }) => !out).length <= 1
    if (!host) return <p className="py-3 text-center text-ink-2">La suite arrive…</p>
    return (
      <Button size={mode === 'local' ? 'lg' : 'md'} tone={mode === 'local' ? 'accent' : 'glass'} onClick={() => send({ type: 'suite' })}>
        {over ? 'Voir le résultat' : mode === 'local' ? 'J’ai fini mon tour' : 'Continuer'}
      </Button>
    )
  }
  if (mine?.out) {
    return (
      <p className="flex items-center justify-center gap-2 py-3 text-center text-ink-2">
        <Skull size={20} /> Tu vois toute la mer. Motus !
      </p>
    )
  }
  const myTurn = phase === 'visee' ? mine !== null : view.shooter === me && me !== null
  if (!myTurn) {
    return (
      <p className="py-3 text-center text-ink-2">
        {mine ? 'Repère déjà ta prochaine cible.' : 'Tu regardes la bataille.'}
      </p>
    )
  }
  const place = aim === null ? '' : cellName(aim, size)
  return (
    <div className="flex gap-2.5">
      {view.canRadar && (
        <button
          type="button"
          aria-pressed={radar}
          aria-label="Radar"
          className={cx(
            'glass grid size-17 shrink-0 place-items-center rounded-3xl transition-transform active:scale-95',
            radar && 'border-[#7dffb2]! bg-[#7dffb2]/20! text-[#7dffb2]',
          )}
          onClick={() => {
            play('sonar')
            buzz('tap')
            onRadar(!radar)
          }}
        >
          <Radar size={30} />
        </button>
      )}
      <Button
        size="lg"
        tone={risky ? 'warn' : 'accent'}
        sound={null}
        icon={!done && !radar && <Crosshair />}
        className="min-w-0 flex-1 px-3!"
        disabled={aim === null || done}
        onClick={fire}
      >
        {done
          ? waiting.length > 2
            ? `On attend ${waiting.length} joueurs`
            : `On attend ${listNames(waiting)}`
          : aim === null
            ? radar
              ? 'Où sonder ?'
              : 'Touche une case'
            : radar
              ? `Sonder autour de ${place}`
              : risky
                ? `Ton bateau est en ${place} !`
                : `Feu en ${place} !`}
      </Button>
    </div>
  )
}

/** Derniers tirs, une phrase par tireur. Les ploufs d'une salve tiennent sur une seule ligne. */
function Report({ view, players }: { view: NavalView; players: Player[] }) {
  const { last, size, phase } = view
  if (last.length === 0) {
    return (
      <p className="flex min-h-11 items-center justify-center text-center text-ink-2">
        Les flottes sont cachées. Bonne chasse !
      </p>
    )
  }
  const salvo = view.tempo === 'salve'
  const groups = [...new Set(last.map(({ by }) => by))].map((by) => {
    const shots = last.filter((shot) => shot.by === by)
    return { by, shots, victims: [...new Set(shots.flatMap(({ hits }) => hits.map((hit) => hit.player)))] }
  })
  const loud = groups.filter(({ victims }) => victims.length > 0 || !salvo)
  const quiet = groups.filter((group) => !loud.includes(group))
  return (
    <ul
      aria-live="polite"
      // Pendant la visée, le compte rendu du tour précédent s'efface un peu.
      className={cx('flex flex-col gap-1.5', phase !== 'bilan' && 'opacity-65')}
    >
      {loud.map(({ by, shots, victims }) => (
        <li
          key={by}
          className={cx(
            'flex min-h-11 animate-rise items-center gap-2.5 rounded-2xl px-2.5 py-1.5',
            shots.some(({ hits }) => hits.some((hit) => hit.sunk > 0))
              ? 'bg-bad/22'
              : victims.length > 0
                ? 'bg-warn/14'
                : 'bg-white/6',
          )}
          style={{ animationDelay: `${salvo ? last.indexOf(shots[0]!) * PACE : 0}ms` }}
        >
          <Shooter by={by} players={players} />
          <span className="min-w-0 flex-1 text-base leading-snug">
            <strong>{by ? findPlayer(players, by).name : 'La foudre'}</strong>{' '}
            {describeShots(shots, players, size)}
          </span>
          <span className="flex pl-1.5">
            {victims.map((id) => (
              <Avatar key={id} player={findPlayer(players, id)} size="xs" className="-ml-1.5" />
            ))}
          </span>
        </li>
      ))}
      {quiet.length > 0 && (
        <li className="flex min-h-11 items-center gap-2.5 rounded-2xl bg-white/6 px-2.5 py-1.5 text-base text-ink-2">
          <span className="flex-1">{loud.length > 0 ? 'À l’eau' : 'Tout est tombé à l’eau'}</span>
          {quiet.map(({ by }) => (
            <Shooter key={by} by={by} players={players} />
          ))}
        </li>
      )}
    </ul>
  )
}

function Shooter({ by, players }: { by: PlayerId | null; players: Player[] }) {
  if (by) return <Avatar player={findPlayer(players, by)} size="xs" />
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#fff04d] text-night">
      <Zap size={16} className="fill-current" />
    </span>
  )
}

/** État des flottes : une barre par bateau, éteinte quand il a coulé. */
function Crew({ view, players }: { view: NavalView; players: Player[] }) {
  const { crew, lengths, phase, shooter, waiting } = view
  // En ligne tant que la largeur le permet, en colonne au-delà.
  const wide = crew.length <= 4
  return (
    <ul
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${crew.length}, minmax(0, 1fr))` }}
    >
      {crew.map(({ id, ships, out, points }) => {
        const player = findPlayer(players, id)
        const locked = phase === 'visee' && !out && !waiting.includes(id)
        return (
          <li
            key={id}
            style={{ '--c': player.color } as CSSProperties}
            className={cx(
              'flex min-w-0 items-center justify-center rounded-2xl py-1.5',
              wide ? 'gap-2' : 'flex-col gap-1.5',
              shooter === id && phase === 'tir' && 'bg-white/10',
            )}
          >
            <span className="relative">
              <Avatar player={player} size={crew.length <= 3 ? 'sm' : 'xs'} dim={out} />
              {(out || locked) && (
                <span
                  className={cx(
                    'absolute -right-1.5 -bottom-1 grid size-4.5 place-items-center rounded-full ring-2 ring-night',
                    out ? 'bg-night-3 text-ink-2' : 'bg-good text-night',
                  )}
                >
                  {out ? <Skull size={12} /> : <Crosshair size={12} strokeWidth={3} />}
                </span>
              )}
            </span>
            <span className={cx('flex flex-col gap-0.75', !wide && 'items-center')}>
              {ships.map((floating, i) => (
                <span
                  key={i}
                  className={cx('h-1.25 rounded-full', floating ? 'bg-[var(--c)]' : 'bg-white/14')}
                  style={{ width: `${lengths[i]! * 6}px` }}
                />
              ))}
              <span className="text-[0.8125rem] leading-none font-semibold whitespace-nowrap text-ink-2">
                {points} {points > 1 ? 'pts' : 'pt'}
                <span className="sr-only">
                  , {player.name}, {out ? 'éliminé' : `${ships.filter(Boolean).length} à flot`}
                </span>
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** Un joueur traîne, sans chrono : l'hôte peut lancer la salve sans lui. */
function Impatient({ view, send }: Props) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setShown(true), 15_000)
    return () => clearTimeout(id)
  }, [])
  if (!shown || view.waiting.length === 0) return null
  return (
    <Button tone="ghost" size="sm" className="mt-2" onClick={() => send({ type: 'force' })}>
      Tirer sans attendre
    </Button>
  )
}
