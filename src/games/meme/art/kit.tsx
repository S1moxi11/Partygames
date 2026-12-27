import type { ReactNode } from 'react'

/**
 * Trousse à dessin des modèles. Uniquement des attributs SVG, ni classe ni
 * variable CSS : l'image reste identique une fois exportée en fichier.
 */
export const INK = '#1c1430'
export const PAPER = '#fffdf6'

type Pair = readonly [number, number]

/** Contour épais, comme au feutre. */
export function Ink({ children, w = 5 }: { children: ReactNode; w?: number }) {
  return (
    <g fill="none" stroke={INK} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  )
}

interface At {
  x: number
  y: number
  /** Agrandissement. Un nombre négatif retourne la figure. */
  s?: number
  flip?: boolean
  r?: number
  children: ReactNode
}

/** Pose une figure dessinée autour de (0, 0). */
export function At({ x, y, s = 1, flip, r = 0, children }: At) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${flip ? -s : s} ${s})`}>{children}</g>
  )
}

/** Case de bande dessinée : ce qui dépasse est coupé. */
export function Cell({ x = 0, y = 0, w, h, fill, children }: { x?: number; y?: number; w: number; h: number; fill: string; children?: ReactNode }) {
  return (
    <svg x={x} y={y} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <rect width={w} height={h} fill={fill} stroke="none" />
      {children}
    </svg>
  )
}

/** Bras ou patte. Son départ, sans contour, se fond dans le corps. */
export function Limb({ d, w, fill }: { d: string; w: number; fill: string }) {
  return (
    <>
      <path d={d} strokeWidth={w + 10} strokeLinecap="butt" />
      <path d={d} stroke={fill} strokeWidth={w} />
    </>
  )
}

// ─── Visages ─────────────────────────────────────────────────────────────

interface EyesProps {
  x?: number
  y?: number
  /** Écart entre le nez et chaque œil. */
  gap?: number
  r?: number
  look?: Pair
  /** Paupière, de 0 (grand ouvert) à 1. */
  lid?: number
  skin?: string
  /** Pente des sourcils : positive en colère, négative inquiète. */
  brow?: number
  browY?: number
  browW?: number
}

export function Eyes({
  x = 0,
  y = 0,
  gap = 19,
  r = 11,
  look = [0, 0],
  lid = 0,
  skin = PAPER,
  brow,
  browY = -24,
  browW = 6,
}: EyesProps) {
  const ry = r * 1.18
  const cut = -ry + lid * 2 * ry
  const half = r * Math.sqrt(Math.max(0, 1 - (cut / ry) ** 2))
  return (
    <g transform={`translate(${x} ${y})`}>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * gap} 0)`}>
          <ellipse rx={r} ry={ry} fill="#fff" strokeWidth={4} />
          <circle
            cx={look[0] * r * 0.48}
            cy={look[1] * ry * 0.42 + Math.max(0, cut) * 0.4}
            r={r * 0.45}
            fill={INK}
            stroke="none"
          />
          {lid > 0 && (
            <path
              d={`M${-half} ${cut} A${r} ${ry} 0 ${cut > 0 ? 1 : 0} 1 ${half} ${cut} Z`}
              fill={skin}
              strokeWidth={4}
            />
          )}
          {brow !== undefined && (
            <path
              d={`M${-side * r * 1.05} ${browY + brow} L${side * r * 1.15} ${browY - brow}`}
              strokeWidth={browW}
            />
          )}
        </g>
      ))}
    </g>
  )
}

/** Yeux fermés : `up` pour un rire, sinon une paupière tranquille. */
export function Shut({
  x = 0,
  y = 0,
  gap = 19,
  w = 10,
  up,
  brow,
  browY = -20,
}: {
  x?: number
  y?: number
  gap?: number
  w?: number
  up?: boolean
  brow?: number
  browY?: number
}) {
  const bend = up ? -w * 0.95 : w * 0.8
  return (
    <g transform={`translate(${x} ${y})`} strokeWidth={5}>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * gap} 0)`}>
          <path d={`M${-w} 0 Q0 ${bend} ${w} 0`} />
          {brow !== undefined && (
            <path d={`M${-side * w} ${browY + brow} L${side * w} ${browY - brow}`} strokeWidth={6} />
          )}
        </g>
      ))}
    </g>
  )
}

const MOUTHS = {
  smile: { d: 'M-17 0 Q0 17 17 0' },
  frown: { d: 'M-15 7 Q0 -9 15 7' },
  flat: { d: 'M-13 0 H13' },
  smirk: { d: 'M-15 3 Q5 11 17 -6' },
  wave: { d: 'M-20 2 Q-15 -7 -10 2 T0 2 T10 2 T20 2' },
  oh: { d: 'M0 -13 C12 -13 12 14 0 14 S-12 -13 0 -13 Z', fill: '#6d1230' },
  whistle: { d: 'M0 -6 C7 -6 7 7 0 7 S-7 -6 0 -6 Z', fill: '#6d1230' },
} as const

export type MouthKind = keyof typeof MOUTHS | 'grin' | 'shout'

export function Mouth({ x = 0, y = 26, s = 1, kind }: { x?: number; y?: number; s?: number; kind: MouthKind }) {
  const at = `translate(${x} ${y}) scale(${s})`
  if (kind === 'grin') {
    return (
      <g transform={at}>
        <path d="M-23 -7 H23 C22 12 12 20 0 20 S-22 12 -23 -7 Z" fill="#6d1230" />
        <path d="M-21 -5 H21 L19 3 H-19 Z" fill="#fff" stroke="none" />
        <path d="M-11 15 Q0 5 11 15 Q0 21 -11 15 Z" fill="#ff6f8d" stroke="none" />
      </g>
    )
  }
  if (kind === 'shout') {
    return (
      <g transform={at}>
        <path d="M-19 -13 Q0 -21 19 -13 L25 13 Q0 33 -25 13 Z" fill="#6d1230" />
        <path d="M-16 -11 Q0 -17 16 -11 L18 -4 Q0 -10 -18 -4 Z" fill="#fff" stroke="none" />
        <path d="M-15 16 Q0 3 15 16 Q0 25 -15 16 Z" fill="#ff6f8d" stroke="none" />
      </g>
    )
  }
  const mouth = MOUTHS[kind]
  return (
    <path
      d={mouth.d}
      transform={at}
      fill={'fill' in mouth ? mouth.fill : 'none'}
    />
  )
}

/** Tête humaine de face, environ 88 × 112, sans cheveux ni expression. */
export function Head({ skin, children }: { skin: string; children?: ReactNode }) {
  return (
    <>
      <path d="M-40 -8 C-54 -14 -58 0 -54 9 C-51 17 -45 18 -40 15 Z" fill={skin} />
      <path d="M40 -8 C54 -14 58 0 54 9 C51 17 45 18 40 15 Z" fill={skin} />
      <path d="M-43 -14 C-43 -60 43 -60 43 -14 V12 C43 42 23 57 0 57 S-43 42 -43 12 Z" fill={skin} />
      {children}
    </>
  )
}

/** Cou et épaules, sous une tête placée en (0, 0). Le buste descend jusqu'au bord. */
export function Bust({ skin, shirt, children }: { skin: string; shirt: string; children?: ReactNode }) {
  return (
    <>
      <path d="M-86 420 V150 C-86 110 -58 92 -20 84 H20 C58 92 86 110 86 150 V420 Z" fill={shirt} />
      <path d="M-18 46 V84 Q0 104 18 84 V46 Z" fill={skin} />
      {children}
    </>
  )
}

export function Sweat({ x, y, s = 1, r = 0 }: { x: number; y: number; s?: number; r?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
      d="M0 -12 C7 -2 9 3 9 7 A9 9 0 0 1 -9 7 C-9 3 -7 -2 0 -12 Z"
      fill="#6fd0ff"
      strokeWidth={4}
    />
  )
}

// ─── Mains ───────────────────────────────────────────────────────────────

/** Index tendu vers la droite. */
export function Pointing({ skin }: { skin: string }) {
  return (
    <>
      <path
        d="M-26 -16 Q-26 -24 -16 -24 H44 C54 -24 54 -8 44 -8 H14 V14 Q14 24 4 24 H-14 Q-26 24 -26 14 Z"
        fill={skin}
      />
      <path d="M14 -8 H0 M14 3 H0 M13 13 H0" strokeWidth={4} />
    </>
  )
}

/** Paume ouverte, doigts vers le haut. */
export function Palm({ skin }: { skin: string }) {
  return (
    <path
      d="M-18 38 V8 C-26 4 -36 -8 -40 -15 C-43 -24 -33 -29 -27 -21 L-18 -10 V-35 C-18 -44 -7 -44 -7 -35 V-16 V-43 C-7 -52 5 -52 5 -43 V-16 V-38 C5 -47 16 -47 16 -38 V-12 V-26 C16 -34 26 -34 26 -26 V8 C26 24 20 28 18 38 Z"
      fill={skin}
    />
  )
}

// ─── Décors ──────────────────────────────────────────────────────────────

/** Rayons partant d'un point, comme une case de manga. */
export function Rays({
  x,
  y,
  r = 420,
  n = 18,
  fill,
  turn = 0,
}: {
  x: number
  y: number
  r?: number
  n?: number
  fill: string
  turn?: number
}) {
  const step = (Math.PI * 2) / n
  const point = (angle: number) =>
    `${(x + Math.cos(angle) * r).toFixed(1)} ${(y + Math.sin(angle) * r).toFixed(1)}`
  const d = Array.from({ length: n }, (_, i) => {
    const angle = turn + i * step
    return `M${x} ${y} L${point(angle)} L${point(angle + step / 2)} Z`
  }).join('')
  return <path d={d} fill={fill} stroke="none" />
}

/** Rangée de flammes. `tops` : hauteur de chaque langue. */
export function Flames({
  x = 0,
  y,
  w,
  tops,
  fill,
}: {
  x?: number
  y: number
  w: number
  tops: readonly number[]
  fill: string
}) {
  const step = w / tops.length
  const d = tops
    .map((h, i) => {
      const a = x + i * step
      return `C${a - step * 0.16} ${y - h * 0.42} ${a + step * 0.36} ${y - h * 0.5} ${a + step * 0.42} ${y - h} C${a + step * 0.62} ${y - h * 0.62} ${a + step * 1.12} ${y - h * 0.5} ${a + step} ${y}`
    })
    .join(' ')
  return <path d={`M${x} ${y} ${d} V${y + 4} H${x} Z`} fill={fill} />
}

/** Étoiles semées toujours au même endroit. */
export function Stars({ list, fill = '#fff' }: { list: readonly (readonly [number, number, number])[]; fill?: string }) {
  return (
    <g fill={fill} stroke="none">
      {list.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
      ))}
    </g>
  )
}

export function Bubble({ x, y, w, h, tail }: { x: number; y: number; w: number; h: number; tail: Pair }) {
  const cx = x + w / 2
  const cy = y + h / 2
  // La pointe part du bord de la bulle, face à celui qui parle.
  const angle = Math.atan2(tail[1] - cy, tail[0] - cx)
  const edge = (turn: number) =>
    `${(cx + Math.cos(angle + turn) * (w / 2 - 6)).toFixed(1)} ${(cy + Math.sin(angle + turn) * (h / 2 - 4)).toFixed(1)}`
  return (
    <>
      <path d={`M${edge(-0.28)} L${tail[0]} ${tail[1]} L${edge(0.28)} Z`} fill={PAPER} />
      <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} fill={PAPER} />
      <path d={`M${edge(-0.24)} L${edge(0.24)}`} stroke={PAPER} strokeWidth={9} />
    </>
  )
}
