import { Dices, RotateCw } from 'lucide-react'
import { useRef, useState } from 'react'
import { findPlayer } from '@/core/players'
import type { ScreenProps } from '@/games/types'
import { cx } from '@/lib/cx'
import { buzz } from '@/lib/haptics'
import { play } from '@/lib/sound'
import { Button } from '@/ui/Button'
import { BoardStage, Stage, Title } from '@/ui/layout'
import { WaitingFor } from '@/ui/people'
import type { NavalAction, NavalView } from './engine'
import {
  cellsOf,
  columnOf,
  isInside,
  openSpots,
  overlaps,
  randomFleet,
  rowOf,
  type Ship,
} from './geometry'
import { Hull, Sea } from './Sea'

type Props = ScreenProps<NavalView, NavalAction>

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

/** Bateau posé au plus près d'une case, sans jamais déborder de la grille. */
function anchor(ship: Ship, column: number, row: number, size: number): Ship {
  const x = clamp(column, ship.down ? size - 1 : size - ship.len)
  const y = clamp(row, ship.down ? size - ship.len : size - 1)
  return { ...ship, at: y * size + x }
}

/** Pivote autour de la case touchée. Si la place est prise, le bateau glisse à la plus proche. */
function turned(fleet: readonly Ship[], index: number, grip: number, size: number): Ship | null {
  const ship = fleet[index]!
  const others = fleet.filter((_, i) => i !== index)
  const pivot = cellsOf(ship, size)[grip]!
  const down = !ship.down
  const wanted = anchor(
    { ...ship, down },
    columnOf(pivot, size) - (down ? 0 : grip),
    rowOf(pivot, size) - (down ? grip : 0),
    size,
  )
  const far = ({ at }: Ship) =>
    Math.abs(columnOf(at, size) - columnOf(wanted.at, size)) +
    Math.abs(rowOf(at, size) - rowOf(wanted.at, size))
  return openSpots(ship.len, others, size)
    .filter((spot) => spot.down === down)
    .reduce<Ship | null>((best, spot) => (!best || far(spot) < far(best) ? spot : best), null)
}

interface Drag {
  index: number
  /** Case du bateau que le doigt tient. */
  grip: number
  ship: Ship
  moved: boolean
}

export function Placement(props: Props) {
  const { view, me, players, host, send } = props
  const [fleet, setFleet] = useState<Ship[]>(() => view.mine?.ships ?? [])
  const [picked, setPicked] = useState(0)
  const [drag, setDrag] = useState<Drag | null>(null)
  const start = useRef(-1)
  const { size, mine } = view
  const color = me ? findPlayer(players, me).color : 'var(--accent)'

  const commit = (ships: Ship[]) => {
    setFleet(ships)
    send({ type: 'placer', ships, ready: false })
  }
  const replace = (index: number, ship: Ship) =>
    commit(fleet.map((item, i) => (i === index ? ship : item)))
  const clash = (index: number, ship: Ship) =>
    !isInside(ship, size) ||
    overlaps(
      ship,
      fleet.filter((_, i) => i !== index),
      size,
    )

  const rotate = (index: number, grip: number) => {
    const ship = turned(fleet, index, grip, size)
    if (!ship) return
    play('flip')
    buzz('tap')
    replace(index, ship)
  }

  /** Bateau sous le doigt, ou juste à côté : les cases sont petites. */
  const grab = (cell: number): Omit<Drag, 'moved'> | null => {
    const near = fleet
      .flatMap((ship, index) =>
        cellsOf(ship, size).map((item, grip) => ({
          index,
          grip,
          ship,
          far: Math.hypot(
            columnOf(item, size) - columnOf(cell, size),
            rowOf(item, size) - rowOf(cell, size),
          ),
        })),
      )
      .sort((a, b) => a.far - b.far)[0]
    return near && near.far < 1.5 ? near : null
  }

  const point = (cell: number, step: 'debut' | 'glisse' | 'fin') => {
    if (step === 'debut') {
      const held = grab(cell)
      start.current = cell
      if (!held) return
      setPicked(held.index)
      setDrag({ ...held, moved: false })
      buzz('tap')
      return
    }
    if (!drag) return
    if (step === 'glisse') {
      if (cell === start.current && !drag.moved) return
      const { down } = drag.ship
      const ship = anchor(
        drag.ship,
        columnOf(cell, size) - (down ? 0 : drag.grip),
        rowOf(cell, size) - (down ? drag.grip : 0),
        size,
      )
      if (ship.at !== drag.ship.at || !drag.moved) setDrag({ ...drag, ship, moved: true })
      return
    }
    setDrag(null)
    if (!drag.moved) {
      rotate(drag.index, drag.grip)
    } else if (clash(drag.index, drag.ship)) {
      play('bad')
      buzz('bad')
    } else {
      play('tap')
      replace(drag.index, drag.ship)
    }
  }

  const steer = (key: string) => {
    const ship = fleet[picked]!
    if (key === ' ' || key === 'Enter') {
      rotate(picked, Math.floor(ship.len / 2))
      return
    }
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key]
    if (!step) return
    const moved = anchor(ship, columnOf(ship.at, size) + step[0]!, rowOf(ship.at, size) + step[1]!, size)
    if (clash(picked, moved)) play('bad')
    else replace(picked, moved)
  }

  if (!mine || mine.ready) {
    return (
      <Stage
        footer={
          mine && (
            <Button
              tone="ghost"
              onClick={() => send({ type: 'placer', ships: mine.ships, ready: false })}
            >
              Modifier ma flotte
            </Button>
          )
        }
      >
        <Title sub={mine ? 'Personne d’autre ne voit tes bateaux.' : undefined}>
          {mine ? 'Flotte en place' : 'Les flottes se placent'}
        </Title>
        {mine && (
          <Sea
            size={size}
            label="Ta flotte"
            className="mb-6 max-w-72 flat:max-w-[min(18rem,var(--pane-h))]"
          >
            {mine.ships.map((ship, index) => (
              <Hull key={index} ship={ship} size={size} color={color} />
            ))}
          </Sea>
        )}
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

  const shown = fleet.map((ship, index) => (drag?.index === index ? drag.ship : ship))
  const bad = drag !== null && drag.moved && clash(drag.index, drag.ship)

  return (
    <BoardStage
      footer={
        <Button
          size="lg"
          sound="good"
          disabled={drag?.moved}
          onClick={() => send({ type: 'placer', ships: fleet, ready: true })}
        >
          Flotte prête
        </Button>
      }
      above={
        <div className="mb-3 text-center">
          <h1 className="text-2xl font-extrabold">Place ta flotte</h1>
          <p className="text-ink-2">Fais glisser un bateau. Touche-le pour le tourner.</p>
        </div>
      }
      board={
        <Sea
          size={size}
          label="Ta flotte. Flèches pour déplacer le bateau choisi, Entrée pour le tourner."
          onPoint={point}
          onKey={steer}
        >
          {shown.map((ship, index) => (
            <Hull
              key={index}
              ship={ship}
              size={size}
              color={bad && drag.index === index ? '#ff5d6c' : color}
              picked={picked === index}
            />
          ))}
        </Sea>
      }
    >
      <p
        role="status"
        className={cx('my-2 text-center font-semibold', bad ? 'text-bad' : 'text-transparent')}
      >
        {bad ? 'Deux bateaux se chevauchent' : '…'}
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <Button
          tone="glass"
          className="px-3!"
          icon={<Dices className="size-5.25" />}
          sound="flip"
          onClick={() => commit(randomFleet(Math.random, view.lengths, size))}
        >
          Au hasard
        </Button>
        <Button
          tone="glass"
          className="px-3!"
          icon={<RotateCw className="size-5" />}
          sound={null}
          onClick={() => rotate(picked, Math.floor(fleet[picked]!.len / 2))}
        >
          Tourner
        </Button>
      </div>
    </BoardStage>
  )
}
