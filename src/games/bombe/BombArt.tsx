import type { CSSProperties } from 'react'

/** Bombe dessinée, qui tremble, rougit et crépite quand la tension monte. */
export function BombArt({ level, lit, className }: { level: number; lit: boolean; className?: string }) {
  // Durée d'un battement : la bombe palpite de plus en plus vite.
  const beat = [1, 0.78, 0.55, 0.36, 0.22][level] ?? 1
  return (
    <div
      aria-hidden
      className={className}
      style={{ '--beat': `${beat}s`, '--heat': level / 4 } as CSSProperties}
    >
      <svg viewBox="0 0 200 200" className={lit ? 'bomb-beat size-full overflow-visible' : 'size-full'}>
        <defs>
          <radialGradient id="bomb-body" cx="36%" cy="32%" r="78%">
            <stop offset="0%" stopColor="#6d678c" />
            <stop offset="35%" stopColor="#342e50" />
            <stop offset="100%" stopColor="#0e0b1a" />
          </radialGradient>
          <radialGradient id="bomb-heat" cx="50%" cy="60%" r="60%">
            <stop offset="0%" stopColor="#ff3b1f" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ff3b1f" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className={level >= 3 && lit ? 'bomb-shake' : undefined}>
          <path
            d="M131 66c10-24 30-10 36-34"
            fill="none"
            stroke="#d8b98a"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <rect x="112" y="52" width="32" height="24" rx="6" fill="#4a4368" transform="rotate(42 128 64)" />
          <circle cx="92" cy="118" r="64" fill="url(#bomb-body)" />
          <circle cx="92" cy="118" r="64" fill="url(#bomb-heat)" className="bomb-heat" />
          <circle cx="92" cy="118" r="64" fill="none" stroke="var(--accent)" strokeWidth="3" opacity="0.85" />
          <path
            d="M50 108c4-18 16-30 34-34"
            fill="none"
            stroke="#fff"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.4"
          />
          {lit && (
            <g transform="translate(167 32)">
              <g className="bomb-spark">
                <circle r="13" fill="#ffb020" opacity="0.4" />
                <path
                  d="M0-19 4-6l13-9-8 13 14 4-14 5 7 13-13-8-5 14-4-14-13 8 8-13-15-4 15-5-8-12 13 8Z"
                  fill="#ffd23f"
                />
                <circle r="5.5" fill="#fff" />
              </g>
            </g>
          )}
        </g>
      </svg>
    </div>
  )
}
