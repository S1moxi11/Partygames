import type { ReactNode } from 'react'
import type { GameId } from '@/games/types'

/** Tube néon : un halo large, un halo serré, la couleur, puis un cœur blanc. */
function Tube({ color = 'var(--accent)', children }: { color?: string; children: ReactNode }) {
  return (
    <>
      <g stroke={color} strokeWidth="12" opacity="0.1">
        {children}
      </g>
      <g stroke={color} strokeWidth="7.5" opacity="0.22">
        {children}
      </g>
      <g stroke={color} strokeWidth="3.6">
        {children}
      </g>
      <g stroke="#fff" strokeWidth="1.2" opacity="0.9">
        {children}
      </g>
    </>
  )
}

const ICONS: Record<GameId, ReactNode> = {
  undercover: (
    <>
      <path d="M20 28.5 23.4 14.6c.5-2 2.6-2.9 4.4-2L32 14.7l4.2-2.1c1.8-.9 3.9 0 4.4 2L44 28.5" />
      <path d="M8 31.5c12-3.6 36-3.6 48 0" />
      <circle cx="21.5" cy="45" r="7.5" />
      <circle cx="42.5" cy="45" r="7.5" />
      <path d="M29 43.6c1.6-1.8 4.4-1.8 6 0" />
    </>
  ),
  bombe: (
    <>
      <circle cx="27" cy="39" r="17.5" />
      <path d="m37.5 24.8 4-4 5.2 5.2-3.8 4" />
      <path d="M44.4 23c1.4-5.4 6-3.2 7.6-8.5" />
      <path d="M53.5 4.5v3M60 11h-3M58 6.4l-2 2" />
      <path d="M17 37.5c.6-4.6 3.8-8 8.2-8.6" />
    </>
  ),
  'faux-artiste': (
    <>
      <path d="M32 9.5C17.5 9.5 7 19.5 7 32.2 7 45 17 54.5 29 54.5c5 0 5.4-4.9 3.4-8.2-2.2-3.8.4-7.3 4.6-7.3h8.4C52.6 39 57 34.6 57 28.2 57 17.2 46 9.5 32 9.5Z" />
      <circle cx="18.5" cy="31" r="3" />
      <circle cx="25.5" cy="20" r="3" />
      <path d="m36 16.5 5.5 5.5M41.5 16.5 36 22" />
      <circle cx="47" cy="28.5" r="3" />
    </>
  ),
  'times-up': (
    <>
      <path d="M16.5 8.5h31M16.5 55.5h31" />
      <path d="M20.5 8.5v6.3c0 8 9 11 9 17.2s-9 9.2-9 17.2v6.3" />
      <path d="M43.5 8.5v6.3c0 8-9 11-9 17.2s9 9.2 9 17.2v6.3" />
      <path d="M27.5 19.5h9M32 38v4M27 49.8c2-3.4 8-3.4 10 0" />
    </>
  ),
  'qui-pourrait': (
    <>
      <path d="M8 24.5h7.5v24H8" />
      <path d="M15.5 27.5c6.5 0 8.5-7 13.5-11.8 3.2-3 7.4.3 5.3 3.9L31.5 25H52c5 0 5 7.5 0 7.5H40.5" />
      <path d="M40.5 32.5h1.8c4.3 0 4.3 6.5 0 6.5H39c4 0 4 6.3-.3 6.3H36c3.6.4 3.1 5.2-.8 5.2h-8.7c-5 0-6.5-4-11-4" />
    </>
  ),
  'telephone-dessine': (
    <>
      <path d="M13 10.5h38c3.6 0 6 2.4 6 6v21c0 3.6-2.4 6-6 6H31l-12.5 11v-11H13c-3.6 0-6-2.4-6-6v-21c0-3.6 2.4-6 6-6Z" />
      <path d="M16.5 32.5c2-13 7.5-14 9-5.5s6 8.5 7.5 0 7.5-8 8.5-1 4 6.5 6 3" />
    </>
  ),
  'petit-bac': (
    <>
      <path d="M17 12h30c3 0 5 2 5 5v33c0 3-2 5-5 5H17c-3 0-5-2-5-5V17c0-3 2-5 5-5Z" />
      <path d="M22 7.5v8M32 7.5v8M42 7.5v8" />
      <path d="m23.5 41 8.5-19.5L40.5 41M26.5 34.5h11M23 48h18" />
    </>
  ),
  'loup-garou': (
    <>
      <path d="m13 8.5 5.5 17C15.5 31 16 37.5 19.5 42L32 56l12.5-14c3.5-4.5 4-11 1-16.5L51 8.5 38.8 19c-4.3-1.5-9.3-1.5-13.6 0L13 8.5Z" />
      <path d="m23 31 6 3.5M41 31l-6 3.5M29.3 45.5h5.4L32 48.8l-2.7-3.3Z" />
    </>
  ),
  'bataille-navale': (
    <>
      <path d="M6.5 36.5h51L51 49.5H14L6.5 36.5Z" />
      <path d="M18.5 36.5v-10h16v10M23.5 26.5v-6h7v6" />
      <path d="M27 20.5V7.5l10 4-10 4" />
      <path d="M40.5 36.5v-5.5h8v5.5M48.5 32.5l9-4.5" />
      <path d="M5.5 57.5c3.3 0 3.3-3 6.6-3s3.3 3 6.6 3 3.3-3 6.6-3 3.3 3 6.6 3 3.4-3 6.7-3 3.3 3 6.6 3 3.3-3 6.6-3 3.3 3 6.6 3" />
    </>
  ),
  insight: (
    <>
      <path d="M4.5 32C11 21 20.5 15.5 32 15.5S53 21 59.5 32C53 43 43.5 48.5 32 48.5S11 43 4.5 32Z" />
      <path d="M32 41.8s-9.3-5.2-9.3-11.6c0-3 2.2-5 4.8-5 2 0 3.6 1.1 4.5 2.8.9-1.7 2.5-2.8 4.5-2.8 2.6 0 4.8 2 4.8 5 0 6.4-9.3 11.6-9.3 11.6Z" />
      <path d="M32 4v5M15 8.5l2.8 4.3M49 8.5l-2.8 4.3M32 60v-5M15 55.5l2.8-4.3M49 55.5l-2.8-4.3" />
    </>
  ),
  meme: (
    <>
      <path d="M14 7h36a7 7 0 0 1 7 7v36a7 7 0 0 1-7 7H14a7 7 0 0 1-7-7V14a7 7 0 0 1 7-7Z" />
      <path d="M17 15.5h30M21 48.5h22" />
      <path d="M20.5 28.5c1.3-2.7 5.2-2.7 6.5 0M37 28.5c1.3-2.7 5.2-2.7 6.5 0" />
      <path d="M22 34.5h20c0 5-4.5 8-10 8s-10-3-10-8Z" />
    </>
  ),
  'blanc-manger': (
    <>
      <path d="M13.5 17h21a5 5 0 0 1 5 5v29a5 5 0 0 1-5 5h-21a5 5 0 0 1-5-5V22a5 5 0 0 1 5-5Z" />
      <path d="M20 11.5 44.5 8a5 5 0 0 1 5.6 4.2L54.8 42a5 5 0 0 1-4.2 5.6l-5.6.8" />
      <path d="M15.5 26.5h17M15.5 34h9.5M15.5 47.5h17" />
    </>
  ),
}

interface IconProps {
  game: GameId
  className?: string
}

export function GameIcon({ game, className }: IconProps) {
  return (
    <svg
      viewBox="-3 -3 70 70"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <Tube>{ICONS[game]}</Tube>
    </svg>
  )
}

/** Deux téléphones qui trinquent. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 80"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <Tube color="#ff5d9e">
        <rect x="17" y="27" width="25" height="44" rx="6" transform="rotate(15 29.5 49)" />
        <path d="M27 65.5h5" transform="rotate(15 29.5 49)" />
      </Tube>
      <Tube color="#22d9e6">
        <rect x="54" y="27" width="25" height="44" rx="6" transform="rotate(-15 66.5 49)" />
        <path d="M64 65.5h5" transform="rotate(-15 66.5 49)" />
      </Tube>
      <Tube color="#ffc940">
        <path d="M48 6v9M34.5 10l4 7.5M61.5 10l-4 7.5" />
      </Tube>
    </svg>
  )
}
