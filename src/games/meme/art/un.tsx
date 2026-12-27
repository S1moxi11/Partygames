import type { ReactNode } from 'react'
import {
  At,
  Bubble,
  Bust,
  Cell,
  Eyes,
  Flames,
  Head,
  Ink,
  INK,
  Limb,
  Mouth,
  PAPER,
  Pointing,
  Rays,
  Shut,
  Stars,
  Sweat,
} from './kit'

/** Deux boutons, un seul choix, beaucoup de sueur. */
export function Boutons() {
  return (
    <Ink>
      <rect y="222" width="400" height="178" fill="#ffd15c" stroke="none" />
      <Rays x={200} y={320} n={20} fill="#ffbf2e" r={260} />
      <At x={200} y={312} s={1.06}>
        <Bust skin="#ffd2a8" shirt="#3b6fe0" />
        <Head skin="#ffd2a8">
          <path
            d="M-45 -8 C-52 -62 -20 -72 4 -68 C40 -70 54 -44 45 -8 C40 -22 34 -30 26 -34 C8 -26 -18 -26 -30 -36 C-38 -28 -42 -20 -45 -8 Z"
            fill="#4b2d1f"
          />
          <Eyes y={-2} look={[0, -0.9]} brow={-6} browY={-21} />
          <Mouth y={31} kind="wave" />
        </Head>
        <Sweat x={-33} y={-26} />
        <Sweat x={30} y={8} s={0.8} />
        <Sweat x={-66} y={-34} r={-24} />
        <Sweat x={68} y={-40} r={24} s={0.9} />
      </At>

      <rect width="400" height="222" fill="#7fb9e6" stroke="none" />
      <path d="M-5 104 H405 V222 H-5 Z" fill="#cfd8e6" />
      <path d="M20 122 h.1 M380 122 h.1 M20 204 h.1 M380 204 h.1" strokeWidth={9} />
      {[100, 300].map((x) => (
        <At key={x} x={x} y={164}>
          <ellipse rx="66" ry="26" cy="8" fill="#66708b" />
          <path d="M-46 -9 V7 A46 18 0 0 0 46 7 V-9 Z" fill="#b4122f" />
          <ellipse rx="46" ry="18" cy="-9" fill="#ff405c" />
          <path d="M-29 -13 Q-14 -21 5 -20" stroke="#ffc2cb" />
        </At>
      ))}
      <rect x="14" y="12" width="172" height="84" rx="8" fill={PAPER} transform="rotate(-2.5 100 54)" />
      <rect x="214" y="12" width="172" height="84" rx="8" fill={PAPER} transform="rotate(2.5 300 54)" />
      <path d="M184 240 V196 H216 V240 Z" fill="#3b6fe0" />
      <At x={200} y={178} r={-90} s={0.86}>
        <Pointing skin="#ffd2a8" />
      </At>
      <path d="M168 132 q-8 8 -3 17 M232 132 q8 8 3 17" strokeWidth={4} />
      <path d="M-5 222 H405" strokeWidth={7} />
    </Ink>
  )
}

function CatHead({ fur, children }: { fur: string; children: ReactNode }) {
  return (
    <>
      <path
        d="M-46 -4 L-43 -54 L-19 -36 Q0 -42 19 -36 L43 -54 L46 -4 C48 28 25 44 0 44 S-48 28 -46 -4 Z"
        fill={fur}
      />
      <path d="M-37 -41 L-36 -21 L-24 -32 Z M37 -41 L36 -21 L24 -32 Z" fill="#f8a8b8" stroke="none" />
      {children}
    </>
  )
}

function Puffer({ color }: { color: string }) {
  return (
    <>
      <path d="M-78 140 C-82 84 -58 58 -34 50 H34 C58 58 82 84 78 140 Z" fill={color} />
      <path d="M-70 84 Q0 104 70 84 M-78 112 Q0 132 78 112" strokeWidth={4} />
      <rect x="-42" y="36" width="84" height="24" rx="12" fill={color} />
    </>
  )
}

/** Un chat en doudoune : non merci, puis oui merci. */
export function Refus() {
  const fur = '#8b93ad'
  const jacket = '#f2542d'
  return (
    <Ink>
      <rect width="400" height="400" fill={PAPER} stroke="none" />
      <Cell w={180} h={200} fill="#ffb648">
        <At x={76} y={86}>
        <Puffer color={jacket} />
        <At x={0} y={0} r={-11}>
          <CatHead fur={fur}>
            <path d="M-11 -38 V-25 M-2 -40 V-24 M7 -39 V-26" strokeWidth={4} />
            <Shut x={-7} y={-4} gap={20} brow={5} browY={-15} />
            <path d="M-13 9 H-1 L-7 16 Z" fill="#f08a9b" />
            <path d="M-17 29 Q-7 19 5 29" />
            <path d="M-34 16 L-58 13 M-34 23 L-57 29 M24 16 L46 12 M24 23 L46 28" strokeWidth={3} />
          </CatHead>
        </At>
        <Limb d="M30 116 C62 108 72 76 68 44" w={28} fill={jacket} />
        <At x={70} y={16} r={8} s={0.92}>
          <ellipse rx="25" ry="27" fill={fur} />
          <path d="M-9 -26 V-13 M9 -26 V-13" strokeWidth={4} />
          <ellipse cy="6" rx="11" ry="9" fill="#f8a8b8" stroke="none" />
        </At>
      </At>
      </Cell>
      <Cell y={200} w={180} h={200} fill="#ffd45e">
      <At x={76} y={86}>
        <Puffer color={jacket} />
        <At x={2} y={0} r={7}>
          <CatHead fur={fur}>
            <path d="M-5 -40 V-26 M4 -41 V-25 M13 -39 V-26" strokeWidth={4} />
            <Shut x={6} y={-3} gap={20} up brow={-4} browY={-17} />
            <path d="M1 8 H13 L7 15 Z" fill="#f08a9b" />
            <path d="M7 15 V20 M7 20 Q0 31 -10 23 M7 20 Q14 31 24 23" />
            <path d="M-24 16 L-46 13 M-24 23 L-45 28 M36 16 L58 12 M36 23 L57 28" strokeWidth={3} />
          </CatHead>
        </At>
        <Limb d="M24 118 C56 114 68 92 70 66" w={28} fill={jacket} />
        <At x={72} y={40} r={-24} s={0.8}>
          <path
            d="M-22 -14 Q-22 -24 -10 -24 H34 C46 -24 46 -6 34 -6 H18 V12 Q16 24 2 24 H-8 Q-22 24 -22 12 Z"
            fill={fur}
          />
          <path d="M18 -6 H4 M17 6 H4" strokeWidth={4} />
        </At>
      </At>
      </Cell>
      <path d="M180 -5 V405 M-5 200 H405" strokeWidth={7} />
    </Ink>
  )
}

/** La tentation passe, le couple trinque. */
export function Distrait() {
  return (
    <Ink>
      <rect width="400" height="400" fill="#bfe0f5" stroke="none" />
      <path
        d="M0 60 H52 V20 H104 V96 H150 V40 H214 V84 H262 V28 H322 V70 H360 V50 H400 V290 H0 Z"
        fill="#a5cbe6"
        stroke="none"
      />
      <path
        d="M16 86 h16 M16 116 h16 M68 48 h18 M68 78 h18 M166 68 h16 M190 68 h12 M166 98 h16 M280 56 h20 M280 86 h20 M280 116 h20"
        stroke="#d6ecfa"
        strokeWidth={10}
      />
      <rect y="284" width="400" height="116" fill="#dcd3c4" stroke="none" />

      {/* Celle qui se retourne contre lui */}
      <At x={326} y={150} s={0.94}>
        <path
          d="M-46 -8 C-56 -66 -14 -76 8 -68 C48 -66 60 -30 56 14 C62 56 58 92 48 116 H-30 C-46 80 -48 40 -46 -8 Z"
          fill="#e9a23b"
        />
        <Bust skin="#ffd9ba" shirt="#8fd3ff" />
        <Head skin="#ffd9ba">
          <path
            d="M-44 -4 C-54 -60 -18 -70 6 -64 C44 -62 52 -34 45 0 C40 -20 30 -34 14 -40 C-4 -28 -28 -26 -38 -30 C-42 -22 -43 -14 -44 -4 Z"
            fill="#f3b44e"
          />
          <Eyes x={-8} y={0} look={[-1, 0]} brow={7} browY={-20} />
          <Mouth x={-8} y={33} kind="oh" />
        </Head>
      </At>

      {/* Lui, la tête ailleurs */}
      <At x={206} y={146}>
        <Bust skin="#f3bd8f" shirt="#3f7fe8">
          <path
            d="M-44 98 L-54 170 M44 98 L54 170 M-16 104 L-18 170 M18 104 L20 170 M-80 128 Q0 142 80 128 M-86 154 Q0 166 86 154"
            stroke="#8bb6ff"
            strokeWidth={4}
          />
        </Bust>
        <Head skin="#f3bd8f">
          <path
            d="M-45 -10 C-56 -52 -30 -72 2 -70 C36 -72 56 -46 47 2 L38 6 C38 -10 34 -24 24 -32 C4 -24 -20 -24 -34 -32 C-40 -26 -43 -18 -45 -10 Z"
            fill="#5b3a26"
          />
          <Eyes x={-12} y={-2} look={[-1, 0.1]} brow={-4} browY={-25} />
          <path d="M-22 10 q-10 8 -1 13" />
          <Mouth x={-14} y={36} kind="whistle" />
          <path d="M-32 34 h-12 M-31 43 l-10 6 M-31 26 l-10 -6" strokeWidth={4} />
        </Head>
      </At>

      {/* Celle qui passe */}
      <At x={70} y={164} s={1.06}>
        <path
          d="M-34 60 C-64 72 -72 104 -66 130 C-60 158 -76 200 -84 240 H72 C64 200 48 158 56 130 C62 104 56 74 34 60 Z"
          fill="#ff3f5e"
        />
        <path d="M-15 40 V66 Q0 78 15 66 V40 Z" fill="#ffd2a8" />
        <path
          d="M-46 -2 C-54 -56 -22 -70 2 -68 C36 -68 54 -42 48 0 C48 34 56 58 44 82 C28 68 6 76 -6 90 C-22 74 -40 78 -54 74 C-42 50 -46 26 -46 -2 Z"
          fill="#3a2131"
        />
        <path d="M-22 -40 Q-34 -6 -26 40 M12 -46 Q26 -4 20 48" stroke="#5d3a50" />
      </At>
    </Ink>
  )
}

/** Une table, une pancarte, aucune intention de céder. */
export function Avis() {
  return (
    <Ink>
      <rect width="400" height="400" fill="#c9ecff" stroke="none" />
      <path d="M0 176 Q100 150 200 170 T400 158 V400 H0 Z" fill="#8ed168" stroke="none" />
      <path d="M306 180 V108 M306 140 l22 -20" stroke="#8a5a33" strokeWidth={14} />
      <path
        d="M306 118 C262 122 256 74 288 64 C290 30 340 26 346 60 C380 66 380 116 340 116 Z"
        fill="#4fae4a"
      />
      <path d="M44 176 V124" stroke="#8a5a33" strokeWidth={11} />
      <path d="M44 132 C10 134 8 96 32 90 C34 62 72 64 72 92 C92 102 86 134 44 132 Z" fill="#5fbe57" />

      <At x={186} y={112}>
        <Bust skin="#ffd2a8" shirt="#2f3f73" />
        <Head skin="#ffd2a8">
          <path
            d="M-45 -4 C-54 -56 -26 -68 0 -66 C34 -70 54 -46 46 -2 L38 -16 C22 -30 -16 -22 -32 -34 C-40 -26 -42 -14 -45 -4 Z"
            fill="#c8542b"
          />
          <Eyes y={-1} look={[0.2, 0]} lid={0.34} skin="#ffd2a8" brow={-2} browY={-23} />
          <path d="M-2 8 q10 6 0 12" />
          <Mouth y={35} kind="smirk" />
        </Head>
      </At>
      {/* Avant-bras posé, et une tasse */}
      <Limb d="M116 232 C112 202 132 194 168 206" w={26} fill="#2f3f73" />
      <ellipse cx="186" cy="208" rx="19" ry="13" fill="#ffd2a8" />
      <At x={286} y={194}>
        <path d="M22 -14 C44 -18 44 14 22 10" strokeWidth={7} />
        <path d="M-24 -26 H24 L20 24 H-20 Z" fill="#ff8a3d" />
        <path d="M-8 -36 q-7 -9 0 -18 M8 -36 q-7 -9 0 -18" stroke="#fff" />
      </At>
      <rect y="240" width="400" height="160" fill="#7cc257" stroke="none" />
      <path d="M18 216 H382 L392 240 H8 Z" fill="#f2f2f2" />
      <path d="M32 240 V400 M368 240 V400" strokeWidth={12} stroke="#7b8296" />
      <path d="M40 240 H360 V384 Q200 396 40 384 Z" fill={PAPER} />
    </Ink>
  )
}

/** Tout brûle, tout va bien. */
export function Incendie() {
  return (
    <Ink>
      <rect width="400" height="400" fill="#ffb52e" stroke="none" />
      <Flames y={330} w={400} tops={[210, 250, 190, 232, 262, 206]} fill="#ff8a1f" />
      <Flames x={-30} y={380} w={170} tops={[190, 236, 150]} fill="#ff5426" />
      <Flames x={266} y={380} w={170} tops={[156, 226, 196]} fill="#ff5426" />
      <path
        d="M0 0 H400 V92 C376 116 350 88 326 104 C300 122 280 90 250 106 C222 122 200 92 170 108 C140 124 118 92 88 108 C58 122 30 92 0 112 Z"
        fill="#54434f"
      />
      <path d="M30 60 q18 -20 38 -4 M150 66 q20 -22 42 -4 M288 58 q18 -18 38 -2" stroke="#7a6673" />

      {/* Un paresseux, un chapeau, un café */}
      <At x={150} y={222}>
        <path d="M-70 160 C-84 84 -56 50 0 50 S84 84 70 160 Z" fill="#a9825f" />
        <path d="M-56 -4 C-60 -58 60 -58 56 -4 C58 40 34 56 0 56 S-58 40 -56 -4 Z" fill="#a9825f" />
        <path d="M-43 2 C-46 -38 46 -38 43 2 C44 32 26 44 0 44 S-44 32 -43 2 Z" fill="#f4dfc0" stroke="none" />
        <path d="M-44 6 Q-28 -14 -8 0 Q-20 14 -44 6 Z M44 6 Q28 -14 8 0 Q20 14 44 6 Z" fill="#5f4433" stroke="none" />
        <circle cx="-19" cy="0" r="6.5" fill={INK} stroke="none" />
        <circle cx="19" cy="0" r="6.5" fill={INK} stroke="none" />
        <circle cx="-17" cy="-2" r="2" fill="#fff" stroke="none" />
        <circle cx="21" cy="-2" r="2" fill="#fff" stroke="none" />
        <ellipse cy="12" rx="9" ry="6.5" fill={INK} stroke="none" />
        <path d="M-20 21 Q0 41 20 21" />
        <path d="M-34 -38 L-26 -70 H26 L34 -38 Z" fill="#4d6bd8" />
        <path d="M-52 -38 Q0 -26 52 -38" strokeWidth={11} />
        <path d="M-50 -39 Q0 -27 50 -39" stroke="#4d6bd8" />
      </At>
      <path d="M-5 330 H405 V400 H-5 Z" fill="#9c5a34" />
      <path d="M20 356 H150 M230 366 H372" stroke="#7b4325" strokeWidth={4} />
      <Limb d="M204 318 C214 326 224 322 234 314" w={22} fill="#a9825f" />
      <At x={252} y={306}>
        <path d="M20 -12 C40 -16 40 14 20 10" strokeWidth={7} />
        <path d="M-22 -24 H22 L18 24 H-18 Z" fill="#fff" />
        <path d="M-8 -34 q-7 -9 0 -18 M8 -34 q-7 -9 0 -18" stroke="#fff" />
      </At>
      <Bubble x={232} y={112} w={158} h={92} tail={[196, 222]} />
      <Flames x={-20} y={404} w={110} tops={[70, 96]} fill="#ffd23f" />
      <Flames x={318} y={404} w={110} tops={[88, 60]} fill="#ffd23f" />
    </Ink>
  )
}

/** Quatre idées, de plus en plus lumineuses. */
export function Cerveau() {
  const rows = [
    { bg: '#23305e', glow: '#5a6fb8', r: 0, brain: '#d98a9f' },
    { bg: '#2b2f80', glow: '#7fa8ff', r: 34, brain: '#ff9fc0' },
    { bg: '#3a1f86', glow: '#9fe3ff', r: 44, brain: '#fff0a8' },
    { bg: '#4a0f7d', glow: '#fff', r: 50, brain: '#fff' },
  ]
  return (
    <Ink>
      <rect width="400" height="400" fill={PAPER} stroke="none" />
      {rows.map(({ bg, glow, r, brain }, i) => (
        <Cell key={bg} x={246} y={i * 100} w={154} h={100} fill={bg}>
          {i === 2 && <Rays x={77} y={42} r={150} n={16} fill="#5a35b0" />}
          {i === 3 && <Rays x={77} y={42} r={150} n={18} fill="#ffcf3f" />}
          {i === 3 && <Stars list={[[12, 20, 3], [143, 26, 4], [16, 84, 4], [140, 80, 3], [28, 50, 2]]} />}
          <At x={77} y={50}>
            <path
              d="M-30 60 C-28 36 -34 34 -38 30 C-46 28 -44 20 -44 14 C-52 12 -50 6 -44 -4 C-46 -34 -20 -44 4 -42 C34 -40 42 -16 36 6 C32 20 30 34 38 60 Z"
              fill={i === 3 ? '#b06bff' : i === 2 ? '#8f7bff' : '#6f7fc4'}
            />
            {r > 0 && <circle cx="0" cy="-12" r={r * 0.56} fill={glow} opacity=".55" stroke="none" />}
            <path
              d="M-24 -6 C-32 -18 -20 -30 -10 -28 C-2 -38 18 -34 20 -24 C32 -20 30 -4 20 -2 C14 6 -14 6 -24 -6 Z"
              fill={brain}
              strokeWidth={4}
            />
            <path d="M-12 -20 q8 0 8 8 M4 -26 q2 9 12 7 M2 -6 q8 -6 16 0" strokeWidth={3} />
            {i === 1 && (
              <path d="M-44 -28 l-12 -8 M44 -28 l12 -8 M-50 -4 h-12 M46 -4 h12" stroke={glow} strokeWidth={4} />
            )}
          </At>
        </Cell>
      ))}
      <path d="M246 -5 V405 M-5 100 H405 M-5 200 H405 M-5 300 H405" strokeWidth={6} />
    </Ink>
  )
}

/** Elle hurle, il dîne. */
export function Chat() {
  return (
    <Ink>
      <rect width="200" height="400" fill="#e7b98a" stroke="none" />
      <path d="M0 260 Q100 236 200 262 V400 H0 Z" fill="#c98f5e" stroke="none" />
      <rect x="200" width="200" height="400" fill="#efe7d6" stroke="none" />
      <path d="M200 40 H400 M200 120 H400 M200 200 H400 M266 0 V280 M334 0 V280" stroke="#e0d5bf" strokeWidth={4} />

      <At x={86} y={196}>
        <path
          d="M-48 -4 C-62 -66 -22 -80 6 -74 C46 -74 62 -40 56 6 C64 50 58 80 62 112 H-60 C-54 70 -46 40 -48 -4 Z"
          fill="#ffd866"
        />
        <Bust skin="#ff9f8a" shirt="#fff" />
        <Head skin="#ff9f8a">
          <path
            d="M-45 -2 C-56 -58 -18 -72 6 -66 C44 -64 54 -36 46 2 C40 -20 28 -34 10 -42 C-6 -28 -28 -24 -38 -28 C-42 -20 -44 -10 -45 -2 Z"
            fill="#ffe28a"
          />
          <Shut x={4} y={-6} gap={20} w={11} up brow={9} browY={-17} />
          <Mouth x={6} y={29} s={0.96} kind="shout" />
          <path d="M-20 4 q-6 10 0 14 M30 4 q6 10 0 14" stroke="#6fd0ff" />
        </Head>
      </At>
      <Limb d="M80 372 C112 362 134 320 141 288" w={26} fill="#fff" />
      <At x={146} y={262} r={-14} s={0.86}>
        <Pointing skin="#ff9f8a" />
      </At>

      <At x={300} y={206} s={1.04}>
        <path d="M-52 120 C-60 66 -36 40 0 40 S60 66 52 120 Z" fill="#fff" />
        <CatHead fur="#fff">
          <Eyes x={-3} y={-4} gap={20} r={10} look={[-1, 0.2]} lid={0.22} skin="#fff" brow={3} browY={-21} browW={5} />
          <path d="M-9 10 H3 L-3 17 Z" fill="#f08a9b" />
          <path d="M-18 29 Q-8 21 2 27 T18 25" />
          <path d="M-32 16 L-60 12 M-32 23 L-58 29 M28 16 L58 12 M28 23 L56 29" strokeWidth={3} />
        </CatHead>
      </At>
      <path d="M200 304 H405 V405 H200 Z" fill="#b8764a" />
      <ellipse cx="300" cy="312" rx="72" ry="18" fill="#fff" />
      <path
        d="M250 306 C244 288 264 286 270 292 C276 276 298 278 302 290 C312 274 336 282 334 296 C350 292 356 306 346 311 C316 322 276 322 250 306 Z"
        fill="#6cc24a"
      />
      <circle cx="284" cy="302" r="9" fill="#ff5a4d" strokeWidth={4} />
      <circle cx="318" cy="306" r="8" fill="#ff5a4d" strokeWidth={4} />
      <path d="M200 -5 V405" strokeWidth={7} />
    </Ink>
  )
}

/** Bouche en rond, yeux écarquillés. */
export function Choc() {
  return (
    <Ink>
      <rect width="400" height="400" fill="#34c6c0" stroke="none" />
      <Rays x={200} y={210} n={22} fill="#2ab3b0" />
      <At x={200} y={216} s={1.22}>
        <path d="M-96 170 C-104 90 -70 60 0 60 S104 90 96 170 Z" fill="#f0a35a" />
        <circle cx="-62" cy="-66" r="25" fill="#f0a35a" />
        <circle cx="62" cy="-66" r="25" fill="#f0a35a" />
        <circle cx="-62" cy="-66" r="12" fill="#ffc2b0" stroke="none" />
        <circle cx="62" cy="-66" r="12" fill="#ffc2b0" stroke="none" />
        <path d="M-92 14 C-100 -62 -54 -88 0 -88 S100 -62 92 14 C94 62 54 82 0 82 S-94 62 -92 14 Z" fill="#f0a35a" />
        <path
          d="M-80 28 C-84 -4 -44 -12 -22 2 C-12 -30 12 -30 22 2 C44 -12 84 -4 80 28 C78 60 44 74 0 74 S-78 60 -80 28 Z"
          fill="#fff3df"
          stroke="none"
        />
        <Eyes y={-16} gap={38} r={20} look={[0, 0]} />
        <circle cx="-34" cy="-21" r="4" fill="#fff" stroke="none" />
        <circle cx="42" cy="-21" r="4" fill="#fff" stroke="none" />
        <path d="M-7 10 H7 L0 18 Z" fill="#f08a9b" />
        <path d="M0 28 C19 28 20 64 0 64 S-19 28 0 28 Z" fill="#6d1230" />
        <path d="M-7 29 h14 v9 h-14 Z" fill="#fff" strokeWidth={4} />
        <circle cx="-62" cy="30" r="10" fill="#ff9d8a" stroke="none" />
        <circle cx="62" cy="30" r="10" fill="#ff9d8a" stroke="none" />
      </At>
    </Ink>
  )
}

