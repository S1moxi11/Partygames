import './sea.css'
import {
  useId,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import type { Player, PlayerId } from '@/core/engine'
import { findPlayer } from '@/core/players'
import { cx } from '@/lib/cx'
import { cellName, columnOf, radarZone, rowOf, type Ship } from './geometry'
import type { ShotView } from './engine'

/** Une case mesure dix unités du dessin. */
const CELL = 10

const frame = (size: number) => {
  const font = size * 0.32
  const margin = font * 1.5
  return { font, margin, side: size * CELL + margin + 0.6 }
}

/** Position d'une case en pourcentage, pour poser du HTML par-dessus la mer. */
export function cellStyle(cell: number, size: number): CSSProperties {
  const { margin, side } = frame(size)
  const at = (index: number) => `${((margin + (index + 0.5) * CELL) / side) * 100}%`
  return { left: at(columnOf(cell, size)), top: at(rowOf(cell, size)) }
}

interface SeaProps {
  size: number
  label: string
  /** Couches dessinées dans la grille. */
  children?: ReactNode
  /** Éléments posés par-dessus, avec `cellStyle`. */
  overlay?: ReactNode
  /** Case sous le doigt. Sans cette fonction, la mer ne réagit pas. */
  onPoint?(cell: number, step: 'debut' | 'glisse' | 'fin'): void
  onKey?(key: string): void
  className?: string
}

/** La grille commune : colonnes en lettres, lignes en chiffres. */
export function Sea({ size, label, children, overlay, onPoint, onKey, className }: SeaProps) {
  const id = useId()
  const svg = useRef<SVGSVGElement>(null)
  const pressed = useRef<number | null>(null)
  const { font, margin, side } = frame(size)
  const lines = Array.from({ length: size - 1 }, (_, i) => (i + 1) * CELL)

  const cellAt = (event: PointerEvent): number => {
    const box = svg.current!.getBoundingClientRect()
    const index = (position: number) => {
      const value = Math.floor(((position / box.width) * side - margin) / CELL)
      return Math.min(size - 1, Math.max(0, value))
    }
    return index(event.clientY - box.top) * size + index(event.clientX - box.left)
  }

  // Un seul doigt à la fois : le second ne fait pas sauter la mire.
  const release = (event: PointerEvent) => {
    if (event.pointerId !== pressed.current) return
    pressed.current = null
    onPoint?.(cellAt(event), 'fin')
  }
  const controls = onPoint && {
    role: 'application',
    tabIndex: 0,
    onKeyDown: (event: KeyboardEvent) => {
      if (!/^(Arrow|Enter$| $)/.test(event.key)) return
      event.preventDefault()
      onKey?.(event.key)
    },
    onPointerDown: (event: PointerEvent) => {
      if (pressed.current !== null) return
      pressed.current = event.pointerId
      event.currentTarget.setPointerCapture(event.pointerId)
      onPoint(cellAt(event), 'debut')
    },
    onPointerMove: (event: PointerEvent) => {
      if (event.pointerId === pressed.current) onPoint(cellAt(event), 'glisse')
    },
    onPointerUp: release,
    // Au doigt, pas de cadre de focus : il est réservé au clavier.
    onMouseDown: (event: MouseEvent) => event.preventDefault(),
    onPointerCancel: release,
  }

  return (
    <div className={cx('relative mx-auto aspect-square w-full', className)}>
      <svg
        ref={svg}
        viewBox={`${-margin} ${-margin} ${side} ${side}`}
        role="img"
        aria-label={label}
        className={cx(
          'size-full overflow-visible rounded-2xl outline-offset-4',
          onPoint && 'cursor-crosshair touch-none',
        )}
        {...controls}
      >
        <defs>
          <radialGradient id={`${id}-fond`} cx="50%" cy="38%" r="80%">
            <stop offset="0" stopColor="#0d3558" />
            <stop offset="0.6" stopColor="#08203a" />
            <stop offset="1" stopColor="#050f20" />
          </radialGradient>
        </defs>
        <rect
          width={size * CELL}
          height={size * CELL}
          rx="2.4"
          fill={`url(#${id}-fond)`}
          stroke="var(--accent)"
          strokeOpacity="0.55"
          strokeWidth="0.5"
        />
        <g stroke="#8fd0ff" strokeOpacity="0.17" strokeWidth="0.28">
          {lines.map((at) => (
            <path key={at} d={`M${at} 0V${size * CELL}M0 ${at}H${size * CELL}`} />
          ))}
        </g>
        <g
          fill="#a9c9e8"
          fontSize={font}
          fontWeight="600"
          textAnchor="middle"
          dominantBaseline="central"
          aria-hidden
        >
          {Array.from({ length: size }, (_, i) => (
            <g key={i}>
              <text x={(i + 0.5) * CELL} y={-margin / 2}>
                {String.fromCharCode(65 + i)}
              </text>
              <text x={-margin / 2} y={(i + 0.5) * CELL}>
                {i + 1}
              </text>
            </g>
          ))}
        </g>
        {children}
      </svg>
      {overlay && <div className="pointer-events-none absolute inset-0">{overlay}</div>}
    </div>
  )
}

interface HullProps {
  ship: Ship
  size: number
  color: string
  /** Coulé : il ne reste que l'épave. */
  wreck?: boolean
  picked?: boolean
}

/** Silhouette vue de haut, la proue sur la première case. */
export function Hull({ ship, size, color, wreck, picked }: HullProps) {
  const { at, len, down } = ship
  const x = columnOf(at, size) * CELL
  const y = rowOf(at, size) * CELL
  const end = len * CELL
  const place = down ? `translate(${x + CELL} ${y}) rotate(90)` : `translate(${x} ${y})`
  return (
    <g transform={place} opacity={wreck ? 0.75 : 1}>
      {picked && (
        <rect
          x="-0.6"
          y="-0.6"
          width={end + 1.2}
          height={CELL + 1.2}
          rx="3.4"
          fill={color}
          fillOpacity="0.2"
          stroke="#fff"
          strokeOpacity="0.85"
          strokeWidth="0.6"
          strokeDasharray="2 1.4"
        />
      )}
      <path
        d={`M1 5C2.6 2.5 5 1.6 8.4 1.6H${end - 3.4}Q${end - 1} 1.6 ${end - 1} 4V6Q${end - 1} 8.4 ${end - 3.4} 8.4H8.4C5 8.4 2.6 7.5 1 5Z`}
        fill={wreck ? '#0a1626' : color}
        fillOpacity={wreck ? 0.85 : 0.42}
        stroke={color}
        strokeWidth={wreck ? 0.6 : 0.9}
        strokeDasharray={wreck ? '1.8 1.2' : undefined}
        strokeLinejoin="round"
      />
      <g fill={wreck ? 'none' : '#fff'} fillOpacity="0.85" stroke={color} strokeWidth="0.45">
        {Array.from({ length: len }, (_, i) => (
          <circle key={i} cx={i * CELL + CELL / 2} cy="5" r={i === Math.floor(len / 2) ? 1.7 : 1.05} />
        ))}
      </g>
    </g>
  )
}

interface MarksProps {
  marks: Record<number, PlayerId[]>
  last: readonly ShotView[]
  size: number
  players: Player[]
  /** Délai entre deux impacts d'une même salve, en millisecondes. */
  pace?: number
}

/** Impacts : une goutte dans l'eau, une croix de la couleur de chaque victime. */
export function Marks({ marks, last, size, players, pace = 0 }: MarksProps) {
  const fresh = new Map(last.map((shot, index) => [shot.cell, { shot, index }]))
  return (
    <>
      {Object.entries(marks).map(([key, victims]) => {
        const cell = Number(key)
        const recent = fresh.get(cell)
        const x = (columnOf(cell, size) + 0.5) * CELL
        const y = (rowOf(cell, size) + 0.5) * CELL
        const late = { '--late': `${(recent?.index ?? 0) * pace}ms` } as CSSProperties
        return (
          <g key={key} style={late}>
            <g className={recent && 'sea-hit'}>
              {victims.length === 0 ? (
                <circle cx={x} cy={y} r="1.35" fill="#bfe4ff" fillOpacity="0.62" />
              ) : (
                <>
                  {victims.map((id, i) => (
                    <circle
                      key={id}
                      cx={x}
                      cy={y}
                      r={4 - i * (3 / victims.length)}
                      fill={findPlayer(players, id).color}
                      stroke="#160a10"
                      strokeWidth="0.5"
                    />
                  ))}
                  <path
                    d={`m${x - 1.9} ${y - 1.9} 3.8 3.8m0-3.8-3.8 3.8`}
                    stroke="#160a10"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                </>
              )}
            </g>
            {recent && (
              <circle
                cx={x}
                cy={y}
                r="4.6"
                fill="none"
                stroke={victims.length > 0 ? '#ffd23f' : '#bfe4ff'}
                strokeWidth="0.7"
                className="sea-ring"
              />
            )}
            {recent?.shot.by === null && (
              <path
                d={`m${x + 1.2} ${y - 5.4}-4 5.6h2.6l-1.4 5 4.6-6.4h-2.8l2.4-4.2Z`}
                fill="#fff04d"
                stroke="#160a10"
                strokeWidth="0.4"
                className="sea-bolt"
              />
            )}
          </g>
        )
      })}
    </>
  )
}

interface ScopeProps {
  cell: number
  size: number
  color: string
  radar?: boolean
  /** Viseur d'un autre joueur, ou tir déjà verrouillé. */
  faint?: boolean
}

/** Viseur : la ligne et la colonne restent visibles sous le doigt. */
export function Scope({ cell, size, color, radar, faint }: ScopeProps) {
  const x = columnOf(cell, size) * CELL
  const y = rowOf(cell, size) * CELL
  const zone = radar ? radarZone(cell, size) : []
  return (
    <g opacity={faint ? 0.75 : 1}>
      <g fill={color} fillOpacity={faint ? 0.07 : 0.15}>
        <rect x={x} width={CELL} height={size * CELL} />
        <rect y={y} width={size * CELL} height={CELL} />
      </g>
      {zone.map((item) => (
        <rect
          key={item}
          x={columnOf(item, size) * CELL + 0.5}
          y={rowOf(item, size) * CELL + 0.5}
          width={CELL - 1}
          height={CELL - 1}
          rx="1.2"
          fill={color}
          fillOpacity="0.2"
          stroke={color}
          strokeWidth="0.5"
          strokeDasharray="1.6 1"
        />
      ))}
      <g
        fill="none"
        stroke={color}
        strokeWidth="1"
        strokeLinecap="round"
        transform={`translate(${x + CELL / 2} ${y + CELL / 2})`}
      >
        <circle r="3.6" stroke="#fff" strokeWidth="1.9" strokeOpacity="0.5" />
        <circle r="3.6" />
        <path d="M0-6.2v3.4M0 6.2V2.8M-6.2 0h3.4M6.2 0H2.8" />
      </g>
    </g>
  )
}

/** Dernier coup de radar : la zone balayée et ce qu'elle cachait. */
export function Echo({ cell, count, size }: { cell: number; count: number; size: number }) {
  const zone = radarZone(cell, size)
  const left = columnOf(zone[0]!, size)
  const top = rowOf(zone[0]!, size)
  const right = columnOf(zone.at(-1)!, size)
  const bottom = rowOf(zone.at(-1)!, size)
  return (
    <g aria-label={`Radar en ${cellName(cell, size)} : ${count}`}>
      <rect
        x={left * CELL + 0.6}
        y={top * CELL + 0.6}
        width={(right - left + 1) * CELL - 1.2}
        height={(bottom - top + 1) * CELL - 1.2}
        rx="2"
        fill="#7dffb2"
        fillOpacity="0.08"
        stroke="#7dffb2"
        strokeWidth="0.7"
        strokeDasharray="2.4 1.6"
      />
      <g transform={`translate(${(right + 1) * CELL - 3.4} ${top * CELL + 3.4})`}>
        <circle r="3.4" fill="#7dffb2" />
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="5"
          fontWeight="800"
          fill="#04140c"
        >
          {count}
        </text>
      </g>
    </g>
  )
}
