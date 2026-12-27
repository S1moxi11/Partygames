import type { ReactNode } from 'react'
import {
  At,
  Bust,
  Cell,
  Eyes,
  Head,
  Ink,
  INK,
  Limb,
  Mouth,
  Palm,
  PAPER,
  Rays,
  Stars,
} from './kit'

function Monkey({ look }: { look: readonly [number, number] }) {
  const fur = '#8a4b2e'
  const face = '#f3c096'
  return (
    <>
      <path d="M-94 330 V152 C-94 104 -50 86 0 86 S94 104 94 152 V330 Z" fill="#3fae6a" />
      <path d="M-93 140 Q0 172 93 140 M-94 178 Q0 210 94 178" stroke="#fff3df" strokeWidth={13} />
      <circle cx="-66" cy="-6" r="22" fill={fur} />
      <circle cx="66" cy="-6" r="22" fill={fur} />
      <circle cx="-68" cy="-6" r="10" fill={face} stroke="none" />
      <circle cx="68" cy="-6" r="10" fill={face} stroke="none" />
      <path d="M-62 -10 C-62 -78 62 -78 62 -10 C68 46 44 72 0 72 S-68 46 -62 -10 Z" fill={fur} />
      <path d="M-10 -62 L-4 -80 L4 -64 L14 -78 L14 -60" fill={fur} />
      <path
        d="M0 -36 C-14 -56 -52 -48 -50 -14 C-50 0 -44 8 -38 12 C-54 28 -44 60 0 60 S54 28 38 12 C44 8 50 0 50 -14 C52 -48 14 -56 0 -36 Z"
        fill={face}
        stroke="none"
      />
      <Eyes y={-13} gap={22} r={16} look={look} />
      <path d="M-5 15 h.1 M5 15 h.1" />
      <path d="M-31 36 Q0 43 31 36" />
    </>
  )
}

/** Le regard de celui qui n'a rien vu, rien entendu. */
export function Singe() {
  return (
    <Ink>
      <Cell w={200} h={400} fill="#ffd45e">
        <At x={98} y={206} s={0.98}>
          <Monkey look={[0, 0]} />
        </At>
      </Cell>
      <Cell x={200} w={200} h={400} fill="#ffb648">
        <At x={102} y={206} s={0.98}>
          <Monkey look={[1, -0.1]} />
        </At>
      </Cell>
      <path d="M200 -5 V405" strokeWidth={7} />
    </Ink>
  )
}

/** Costume, courbe, confiance aveugle. */
export function Affaires() {
  const skin = '#ecc9bd'
  return (
    <Ink>
      <rect width="400" height="400" fill="#16305f" stroke="none" />
      <path
        d="M0 60 H400 M0 130 H400 M0 200 H400 M0 270 H400 M0 340 H400 M60 0 V400 M130 0 V400 M200 0 V400 M270 0 V400 M340 0 V400"
        stroke="#28497f"
        strokeWidth={3}
      />
      <path
        d="M12 40 h26 M50 40 h12 M150 96 h30 M340 40 h30 M12 168 h20 M356 250 h26 M300 320 h34 M348 320 h12 M230 24 h18"
        stroke="#4d78bd"
        strokeWidth={6}
      />
      <path
        d="M190 372 L236 300 L276 326 L340 190 L316 180 L376 110 L396 204 L371 196 L292 372 L246 344 L226 378 Z"
        fill="#ff8a2b"
      />
      <At x={136} y={196} s={1.3}>
        <Bust skin={skin} shirt="#2f3f73">
          <path d="M-20 84 L0 132 L20 84 L8 80 H-8 Z" fill="#fff" />
          <path d="M-20 84 L-34 104 L-20 116 L-28 128 L0 172 L28 128 L20 116 L34 104 L20 84" />
          <path d="M-7 96 H7 L4 108 L11 148 L0 160 L-11 148 L-4 108 Z" fill="#f2384a" strokeWidth={4} />
        </Bust>
        <path d="M-18 46 V80 Q0 98 18 80 V46 Z" fill={skin} />
        <Head skin={skin}>
          <path d="M-28 -10 Q-18 -18 -8 -10 M8 -10 Q18 -18 28 -10" stroke="#c99c8f" />
          <path d="M-26 0 H-10 M10 0 H26" strokeWidth={4} />
          <path d="M0 -8 V14 Q0 20 -8 19" stroke="#c99c8f" />
          <path d="M-12 34 H12" />
          <path d="M-29 -24 Q-24 -38 -8 -41" stroke="#fff" strokeWidth={7} opacity=".7" />
        </Head>
      </At>
    </Ink>
  )
}

function DogFace({ children, fur }: { children: ReactNode; fur: string }) {
  return (
    <>
      <path d="M-38 -8 C-38 -48 38 -48 38 -8 C44 24 24 40 0 40 S-44 24 -38 -8 Z" fill={fur} />
      <path d="M-26 8 C-26 -6 26 -6 26 8 C28 28 14 37 0 37 S-28 28 -26 8 Z" fill="#fff1d8" stroke="none" />
      <path d="M-8 6 H8 L0 15 Z" fill={INK} />
      {children}
    </>
  )
}

/** La version d'avant, taillée dans le roc. Et celle d'aujourd'hui. */
export function Costaud() {
  const fur = '#e3a452'
  return (
    <Ink>
      <rect width="400" height="400" fill="#dfeefb" stroke="none" />
      <path d="M-5 326 H405 V405 H-5 Z" fill="#b7cfe4" stroke="none" />
      <At x={116} y={128}>
        <path d="M-40 160 L-48 246 H-12 L-4 176 H4 L12 246 H48 L40 160 Z" fill={fur} />
        <path d="M-30 24 C-76 26 -108 48 -106 82 C-104 104 -80 108 -66 98 L-46 176 H46 L66 98 C80 108 104 104 106 82 C108 48 76 26 30 24 Z" fill={fur} />
        <path d="M-40 60 Q-48 100 -34 172 H34 Q48 100 40 60 Q0 40 -40 60 Z" fill="#fff1d8" stroke="none" />
        <path d="M0 56 V166 M-46 88 Q-24 108 0 92 Q24 108 46 88 M-24 122 H24 M-22 146 H22" strokeWidth={4} />
        <Limb d="M-90 80 C-112 112 -104 146 -56 154" w={30} fill={fur} />
        <Limb d="M90 80 C112 112 104 146 56 154" w={30} fill={fur} />
        <circle cx="-52" cy="154" r="16" fill={fur} />
        <circle cx="52" cy="154" r="16" fill={fur} />
        <path d="M-34 -28 L-32 -62 L-10 -42 Z M34 -28 L32 -62 L10 -42 Z" fill={fur} />
        <DogFace fur={fur}>
          <Eyes y={-11} gap={16} r={7} look={[0, 0]} lid={0.34} skin={fur} brow={5} browY={-14} browW={5} />
          <path d="M0 15 V20 M-13 25 Q0 18 13 25" strokeWidth={4} />
        </DogFace>
      </At>
      <At x={312} y={250} s={0.9}>
        <path d="M58 106 C82 100 78 74 64 78" strokeWidth={17} />
        <path d="M58 106 C82 100 78 74 64 78" stroke={fur} strokeWidth={8} />
        <path d="M-40 116 C-52 58 -36 28 0 28 S52 58 48 116 Z" fill={fur} />
        <path d="M-18 50 C-24 74 -24 96 -20 116 H18 C22 92 22 72 14 50 Z" fill="#fff1d8" stroke="none" />
        <path d="M-22 84 V116 M22 84 V116 M-34 116 h26 M10 116 h28" strokeWidth={5} />
        <path d="M-32 -30 C-56 -38 -64 -10 -54 10 C-44 14 -38 0 -34 -12 Z M32 -30 C56 -38 64 -10 54 10 C44 14 38 0 34 -12 Z" fill="#b87a34" />
        <DogFace fur={fur}>
          <Eyes y={-11} gap={16} r={10} look={[0, 0.7]} brow={-6} browY={-20} browW={5} />
          <path d="M0 15 V20 M-10 28 Q0 19 10 28" strokeWidth={4} />
          <path d="M-22 4 v14 M22 4 v14" stroke="#5cc4ff" strokeWidth={6} />
        </DogFace>
      </At>
    </Ink>
  )
}

/** Un raptor face aux grandes questions. */
export function Philo() {
  const skin = '#5fbf55'
  return (
    <Ink>
      <rect width="400" height="400" fill="#2f8f5b" stroke="none" />
      <Rays x={190} y={200} n={18} fill="#38a469" />
      <path
        d="M44 405 C40 330 40 268 78 214 C72 140 128 96 196 104 C262 104 334 128 350 164 C358 188 340 204 312 204 C276 206 248 214 232 232 C262 276 272 330 268 405 Z"
        fill={skin}
      />
      <path d="M120 405 C108 330 132 262 206 240 C240 290 246 340 242 405 Z" fill="#cdeaa0" stroke="none" />
      <path d="M92 188 l-20 -12 M84 232 l-24 -2 M66 280 l-24 4 M56 330 l-24 10 M112 146 l-16 -18 M148 120 l-8 -22" stroke="#3c8f3b" strokeWidth={13} />
      <path d="M44 405 C40 330 40 268 78 214 C72 140 128 96 196 104" />
      <path d="M350 172 C316 176 262 172 220 190 Q206 196 200 186" />
      <path d="M330 175 l-5 12 l-9 -11 M304 176 l-5 12 l-9 -11 M278 178 l-5 12 l-9 -10 M252 183 l-4 11 l-9 -8" fill="#fff" strokeWidth={4} />
      <ellipse cx="318" cy="142" rx="5" ry="3.5" fill={INK} stroke="none" />
      <circle cx="194" cy="146" r="22" fill="#ffe98a" />
      <ellipse cx="201" cy="137" rx="6" ry="11" fill={INK} stroke="none" />
      <path d="M170 128 Q190 112 220 126" strokeWidth={9} />
      <Limb d="M196 362 C226 350 268 316 282 262" w={26} fill={skin} />
      <path
        d="M264 262 C262 242 272 232 278 214 C284 220 284 230 284 238 C288 226 296 220 304 212 C306 222 302 232 298 242 C304 236 312 234 320 232 C316 246 306 262 298 268 Z"
        fill={skin}
      />
    </Ink>
  )
}

function Goose({ children }: { children: ReactNode }) {
  return (
    <>
      <path d="M-34 60 C-86 84 -92 150 -70 200 H62 C72 130 44 96 26 74 Z" fill="#fff" />
      <path d="M-34 -6 C-34 -50 30 -52 32 -10 C32 8 24 22 24 44 C24 60 28 72 32 82 C6 104 -34 92 -40 70 C-26 40 -34 20 -34 -6 Z" fill="#fff" />
      {children}
    </>
  )
}

/** Exactement la même oie, avec un peu plus de tenue. */
export function Chic() {
  return (
    <Ink>
      <rect width="400" height="400" fill={PAPER} stroke="none" />
      <Cell w={180} h={200} fill="#8fd8f5">
        <At x={78} y={82}>
          <Goose>
            <path d="M24 -14 C44 -20 68 -10 74 2 C62 14 36 12 26 8 Z" fill="#ff9a2e" />
            <path d="M34 -2 H66" strokeWidth={4} />
            <Eyes x={2} y={-14} gap={13} r={10} look={[0.9, 0.4]} />
            <path d="M-56 118 q18 16 36 4 M-48 144 q18 14 34 4" strokeWidth={4} />
          </Goose>
        </At>
      </Cell>
      <Cell y={200} w={180} h={200} fill="#7b5cf0">
        <Rays x={90} y={90} n={16} r={190} fill="#8b6dfb" />
        <At x={78} y={98}>
          <Goose>
            <path d="M-74 124 C-60 96 -44 80 -30 74 C-6 96 14 92 32 82 C52 100 66 140 62 205 H-72 C-84 176 -82 146 -74 124 Z" fill="#2b2540" />
            <path d="M-20 88 L0 140 L20 90 Z" fill="#fff" />
            <path d="M0 96 L-18 86 V108 Z M0 96 L18 86 V108 Z" fill="#f2384a" strokeWidth={4} />
            <path d="M24 -14 C44 -20 68 -10 74 2 C62 14 36 12 26 8 Z" fill="#ff9a2e" />
            <path d="M34 0 Q50 8 66 -2" strokeWidth={4} />
            <path d="M-22 -12 Q-13 -4 -4 -12" />
            <circle cx="16" cy="-12" r="14" fill="#dff4ff" stroke="#ffc42e" strokeWidth={6} />
            <circle cx="16" cy="-10" r="5" fill={INK} stroke="none" />
            <path d="M4 -18 H28" strokeWidth={4} />
            <path d="M18 3 C14 30 22 40 12 62" stroke="#ffc42e" strokeWidth={4} />
            <path d="M-28 -38 L-22 -84 H22 L28 -40 Z" fill="#2b2540" />
            <path d="M-26 -52 H26" stroke="#f2384a" strokeWidth={9} />
            <path d="M-44 -36 Q0 -50 44 -38" strokeWidth={11} />
          </Goose>
        </At>
      </Cell>
      <path d="M180 -5 V405 M-5 200 H405" strokeWidth={7} />
    </Ink>
  )
}

/** Une question sincère, posée au mauvais insecte. */
export function Papillon() {
  const skin = '#ffd9ba'
  return (
    <Ink>
      <rect width="400" height="400" fill="#ffe7b3" stroke="none" />
      <circle cx="330" cy="60" r="120" fill="#ffdb8f" stroke="none" />
      <path d="M-5 250 C60 216 120 244 190 232 S330 206 405 240 V405 H-5 Z" fill="#7cc96a" stroke="none" />
      <path d="M-5 210 C10 150 60 160 64 196 C90 180 116 206 100 236 H-5 Z" fill="#5aae55" stroke="none" />
      <path d="M405 214 C382 176 340 186 340 214 C318 208 306 232 318 246 H405 Z" fill="#5aae55" stroke="none" />
      <At x={122} y={142} s={1.08}>
        <Bust skin={skin} shirt="#f7f7f7">
          <path d="M-30 90 L-14 118 L0 96 L14 118 L30 90" />
          <path d="M-8 100 H8 L4 112 L9 150 L0 162 L-9 150 L-4 112 Z" fill="#3f7fe8" strokeWidth={4} />
        </Bust>
        <Head skin={skin}>
          <path
            d="M-46 -4 C-58 -54 -26 -74 0 -70 C32 -74 58 -52 46 -4 L36 -12 L30 -34 L14 -20 L2 -38 L-12 -20 L-26 -36 L-36 -10 Z"
            fill="#27406f"
          />
          <g fill="#fff" fillOpacity=".7">
            <rect x="-33" y="-14" width="30" height="24" rx="8" />
            <rect x="9" y="-14" width="30" height="24" rx="8" />
            <path d="M-3 -4 H9" />
          </g>
          <circle cx="-12" cy="-2" r="5" fill={INK} stroke="none" />
          <circle cx="30" cy="-2" r="5" fill={INK} stroke="none" />
          <path d="M-26 -24 l16 -4 M14 -28 l16 4" />
          <Mouth x={6} y={32} kind="whistle" />
        </Head>
      </At>
      <Limb d="M150 330 C196 322 228 292 246 252" w={30} fill="#f7f7f7" />
      <At x={256} y={214} r={24} s={0.92} flip>
        <Palm skin={skin} />
      </At>
      <At x={318} y={112} r={10}>
        <path d="M0 0 C-14 -46 -62 -50 -58 -16 C-56 6 -24 12 0 4 Z M0 4 C-30 8 -48 28 -34 44 C-20 54 -4 30 0 8 Z" fill="#ffc42e" />
        <path d="M0 0 C14 -46 62 -50 58 -16 C56 6 24 12 0 4 Z M0 4 C30 8 48 28 34 44 C20 54 4 30 0 8 Z" fill="#ffc42e" />
        <circle cx="-38" cy="-20" r="7" fill="#ff7a2b" stroke="none" />
        <circle cx="38" cy="-20" r="7" fill="#ff7a2b" stroke="none" />
        <path d="M0 -14 V28" strokeWidth={9} />
        <path d="M0 -14 Q-6 -32 -16 -34 M0 -14 Q6 -32 16 -34" strokeWidth={4} />
      </At>
    </Ink>
  )
}

/** Ta conscience, avec une capuche et de très mauvais conseils. */
export function Miroir() {
  const skin = '#ffd2a8'
  return (
    <Ink>
      <rect width="200" height="400" fill="#ffd9a0" stroke="none" />
      <rect x="200" width="200" height="400" fill="#3d2b63" stroke="none" />
      <path d="M200 0 V400" stroke="#8a6db8" strokeWidth={9} />
      <At x={92} y={148} s={1.06}>
        <Bust skin={skin} shirt="#35b56a">
          <path d="M-52 98 C-40 74 40 74 52 98 C36 118 -36 118 -52 98 Z" fill="#2c9a59" />
        </Bust>
        <path d="M-18 46 V84 Q0 104 18 84 V46 Z" fill={skin} />
        <Head skin={skin}>
          <path
            d="M-46 0 C-58 -54 -26 -72 0 -70 C34 -72 56 -46 46 -2 C42 -22 34 -30 22 -34 C0 -26 -20 -28 -32 -34 C-40 -26 -44 -14 -46 0 Z"
            fill="#8a4b2e"
          />
          <Eyes x={8} y={-1} look={[1, 0]} brow={-6} browY={-22} />
          <Mouth x={9} y={33} kind="wave" s={0.8} />
        </Head>
      </At>
      <At x={308} y={148} s={1.06}>
        <Bust skin={skin} shirt="#1f1833" />
        <path d="M-66 104 C-80 40 -70 -86 0 -88 S80 40 66 104 C44 126 -44 126 -66 104 Z" fill="#1f1833" />
        <path d="M-42 40 C-52 -10 -42 -62 0 -62 S52 -10 42 40 C34 62 16 70 0 70 S-34 62 -42 40 Z" fill="#b98a6a" />
        <path d="M-46 4 C-52 -24 -38 -62 0 -62 S52 -24 46 4 Q0 -22 -46 4 Z" fill="#6d4c4a" stroke="none" />
        <Eyes x={-8} y={0} look={[-1, 0]} lid={0.4} skin="#6d4c4a" brow={8} browY={-15} />
        <Mouth x={-8} y={36} kind="grin" s={0.9} />
      </At>
    </Ink>
  )
}

/** Une pierre, une pensée émue. */
export function Tombe() {
  return (
    <Ink>
      <rect width="400" height="400" fill="#34406f" stroke="none" />
      <circle cx="78" cy="84" r="46" fill="#ffeeb8" stroke="none" />
      <circle cx="62" cy="74" r="8" fill="#f2dc98" stroke="none" />
      <circle cx="92" cy="98" r="11" fill="#f2dc98" stroke="none" />
      <Stars list={[[30, 180, 2], [180, 34, 2], [260, 60, 3], [350, 40, 2], [376, 150, 2], [140, 120, 2]]} />
      <path d="M-5 320 C80 292 320 292 405 320 V405 H-5 Z" fill="#3d6b4e" />
      <path d="M30 330 V262 M8 284 H52" strokeWidth={21} />
      <path d="M30 330 V262 M8 284 H52" stroke="#97a0b8" strokeWidth={11} />
      {/* Fantôme curieux */}
      <At x={338} y={236} r={8}>
        <path d="M-34 74 V-6 C-34 -52 34 -52 34 -6 V74 L20 60 L6 76 L-8 60 L-22 76 Z" fill="#fff" />
        <Eyes x={-6} y={-8} gap={11} r={6} look={[-1, 0.4]} />
        <Mouth x={-6} y={14} s={0.7} kind="oh" />
      </At>
      <path d="M78 346 V178 C78 74 316 74 316 178 V346 Z" fill="#aeb6ca" />
      <path d="M94 346 V180 C94 94 300 94 300 180 V346" stroke="#8d96ae" />
      <path d="M296 300 l-16 14 l6 14 l-14 16" stroke="#6b738b" strokeWidth={4} />
      <path d="M48 350 H346 V376 H48 Z" fill="#97a0b8" />
      {/* Fleurs */}
      {[
        [96, 352, '#ff6f8d'],
        [120, 344, '#ffc42e'],
        [144, 354, '#ff6f8d'],
      ].map(([x, y, color]) => (
        <At key={x} x={Number(x)} y={Number(y)}>
          <path d="M0 8 V40" stroke="#2f8f4e" strokeWidth={5} />
          <circle r="11" fill={String(color)} strokeWidth={4} />
          <circle r="3.5" fill="#fff" stroke="none" />
        </At>
      ))}
    </Ink>
  )
}
