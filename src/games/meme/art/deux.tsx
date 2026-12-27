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
  PAPER,
  Pointing,
  Rays,
  Shut,
  Stars,
  Sweat,
} from './kit'

/** La sortie, prise au tout dernier moment. */
export function Sortie() {
  return (
    <Ink>
      <rect width="400" height="400" fill="#bfe6ff" stroke="none" />
      <path d="M-5 214 Q90 186 190 204 T405 196 V405 H-5 Z" fill="#8fd06d" stroke="none" />
      <path d="M174 204 H222 L330 405 H20 Z" fill="#59617a" />
      <path d="M212 262 C262 236 330 226 405 222 V292 C352 294 316 318 304 362 Z" fill="#59617a" />
      <path d="M213 263 L304 361" stroke="#59617a" strokeWidth={9} />
      <path d="M196 222 L193 244 M189 268 L184 300 M178 330 L170 384" stroke="#fff" strokeWidth={6} />
      <path d="M100 405 C150 352 176 330 214 322 M136 408 C176 366 206 350 236 340" stroke={INK} strokeWidth={6} opacity=".75" />

      <path d="M30 130 V226 M370 130 V214" strokeWidth={11} stroke="#6b7387" />
      <rect x="12" y="10" width="182" height="122" rx="10" fill="#1f55d6" />
      <rect x="206" y="10" width="182" height="122" rx="10" fill="#1f55d6" />
      <rect x="20" y="18" width="166" height="106" rx="6" stroke="#fff" strokeWidth={3} />
      <rect x="214" y="18" width="166" height="106" rx="6" stroke="#fff" strokeWidth={3} />
      <path d="M103 117 V95 M92 104 L103 93 L114 104" stroke="#fff" strokeWidth={6} />
      <path d="M286 117 L306 97 M290 95 H308 V113" stroke="#fff" strokeWidth={6} />

      <g fill="#fff" strokeWidth={4}>
        <circle cx="172" cy="330" r="17" />
        <circle cx="150" cy="342" r="13" />
        <circle cx="190" cy="346" r="14" />
      </g>
      <At x={256} y={292} r={-17}>
        <path d="M-76 16 C-80 -8 -66 -14 -50 -17 L-30 -46 H26 L50 -17 C70 -14 80 -6 78 16 Z" fill="#f2384a" />
        <path d="M-37 -18 L-22 -38 H-6 V-18 Z M4 -18 V-38 H21 L37 -18 Z" fill="#d9f3ff" strokeWidth={4} />
        <path d="M76 -2 h-10 M-76 -2 h9" stroke="#ffd23f" strokeWidth={7} />
        {[-44, 44].map((x) => (
          <g key={x}>
            <circle cx={x} cy="18" r="17" fill="#2b2540" />
            <circle cx={x} cy="18" r="6.5" fill="#cfd8e6" strokeWidth={3} />
          </g>
        ))}
        <path d="M-92 -20 h-26 M-94 -36 h-16 M-96 -4 h-20" strokeWidth={4} />
      </At>
    </Ink>
  )
}

function Astronaut({ children }: { children?: ReactNode }) {
  return (
    <>
      <rect x="6" y="30" width="58" height="84" rx="16" fill="#aab4c8" />
      <Limb d="M-20 126 C-26 150 -40 158 -34 186" w={28} fill="#f4f6fb" />
      <Limb d="M20 126 C24 150 14 166 26 188" w={28} fill="#f4f6fb" />
      <path d="M-50 190 q4 -14 18 -12 q14 0 14 14 q-16 8 -32 -2 Z M12 194 q2 -16 16 -14 q16 0 14 14 q-14 8 -30 0 Z" fill="#aab4c8" />
      <path d="M-44 128 C-52 70 -36 38 0 38 S52 70 44 128 C40 150 -40 150 -44 128 Z" fill="#f4f6fb" />
      <circle r="46" fill="#f4f6fb" />
      <path d="M-40 -14 C-34 -34 6 -34 14 -12 C20 14 6 28 -14 28 C-36 28 -46 10 -40 -14 Z" fill="#2c3a7d" />
      <path d="M-28 -10 Q-24 -22 -10 -21" stroke="#9db4ff" strokeWidth={6} />
      <rect x="-22" y="72" width="30" height="20" rx="5" fill="#ff8a3d" strokeWidth={4} />
      {children}
    </>
  )
}

/** Une révélation en apesanteur. Et une banane. */
export function Astronautes() {
  return (
    <Ink>
      <rect width="400" height="400" fill="#120d38" stroke="none" />
      <Stars
        list={[
          [30, 40, 2], [70, 150, 3], [120, 30, 2], [180, 120, 2], [240, 60, 3], [290, 22, 2], [350, 70, 3],
          [380, 140, 2], [330, 170, 2], [220, 380, 2], [384, 360, 3], [260, 200, 2], [16, 210, 2], [200, 200, 1.6],
        ]}
      />
      <circle cx="38" cy="372" r="142" fill="#38a4ff" />
      <path
        d="M-10 262 C20 246 62 252 70 276 C74 296 40 296 46 318 C52 340 20 342 2 326 C-14 314 -24 282 -10 262 Z M96 300 C120 290 150 310 156 336 C160 356 130 350 118 366 C106 380 92 352 98 336 C102 322 84 310 96 300 Z M40 366 C64 356 84 376 78 405 H22 C20 390 26 374 40 366 Z"
        fill="#5fcf63"
        strokeWidth={4}
      />
      <At x={172} y={226} s={0.8} r={-6}>
        <Astronaut>
          <Limb d="M-26 74 C-54 82 -66 104 -64 124" w={24} fill="#f4f6fb" />
        </Astronaut>
      </At>
      <At x={326} y={236} s={0.94}>
        <Astronaut />
        <Limb d="M-22 76 C-44 84 -58 72 -76 62" w={26} fill="#f4f6fb" />
        <At x={-92} y={52} r={-8}>
          <path
            d="M14 16 C-10 22 -44 14 -62 -16 C-64 -22 -56 -26 -52 -20 C-38 -2 -16 -2 4 -6 C18 -8 26 12 14 16 Z"
            fill="#ffe14d"
          />
          <path d="M-60 -20 l-5 -7" strokeWidth={8} />
        </At>
        <circle cx="-78" cy="62" r="15" fill="#d3daea" />
      </At>
    </Ink>
  )
}

/** Deux bras que tout oppose, une poigne en commun. */
export function Poignee() {
  const left = '#8a5230'
  const right = '#ffd2a8'
  return (
    <Ink>
      <rect width="400" height="400" fill="#ff8d3a" stroke="none" />
      <Rays x={200} y={170} n={20} fill="#ffa24f" />
      {/* Bras droit, derrière */}
      <path
        d="M405 262 C360 244 330 246 296 222 C280 210 262 196 250 178 L208 214 C226 250 262 306 300 340 C330 368 366 384 405 392 Z"
        fill={right}
      />
      <path d="M405 246 L352 232 L322 366 L405 405 Z" fill="#3f7fe8" />
      <path d="M352 232 L322 366" strokeWidth={9} />
      {/* Bras gauche, devant */}
      <path
        d="M-5 262 C40 244 70 246 104 222 C120 210 138 196 150 178 L192 214 C174 250 138 306 100 340 C70 368 34 384 -5 392 Z"
        fill={left}
      />
      <path d="M104 262 Q120 262 132 246" strokeWidth={4} />
      <path d="M296 262 Q280 262 268 246" strokeWidth={4} />
      <path d="M-5 246 L48 232 L78 366 L-5 405 Z" fill="#fff" />
      <path d="M48 232 L78 366" strokeWidth={9} />
      {/* Mains serrées */}
      <path
        d="M262 190 C284 160 278 118 246 104 C222 94 196 104 190 128 L200 208 C222 220 246 212 262 190 Z"
        fill={right}
      />
      <path
        d="M138 190 C116 160 122 118 154 104 C178 94 210 104 218 128 C226 160 206 206 184 212 C166 214 150 206 138 190 Z"
        fill={left}
      />
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x="-30"
          y="-10.5"
          width="62"
          height="21"
          rx="10.5"
          fill={right}
          transform={`translate(${166 + i * 9} ${132 + i * 19}) rotate(${12 + i * 3})`}
        />
      ))}
      <path d="M196 118 C196 98 216 96 230 102 L254 112 C268 120 260 138 246 134 L222 128 Z" fill={left} />
    </Ink>
  )
}

function Bike({ stick }: { stick?: boolean }) {
  return (
    <>
      <circle cx="-34" cy="0" r="23" strokeWidth={5} />
      <circle cx="34" cy="0" r="23" strokeWidth={5} />
      <path d="M-34 -18 V18 M-52 0 H-16 M34 -18 V18 M16 0 H52" stroke="#8b93ad" strokeWidth={2.5} />
      <path d="M-34 0 L-14 -34 H22 L2 0 H-34 M-14 -34 L2 0 M34 0 L20 -44 H30 M-22 -36 H-6" stroke="#f2384a" strokeWidth={6} />
      {stick && <path d="M10 -58 L48 14" stroke="#8a5a33" strokeWidth={8} />}
    </>
  )
}

/** Trois cases : on roule, on se sabote, on accuse. */
export function Velo() {
  const skin = '#ffd2a8'
  const hair = <path d="M-19 -4 C-24 -28 24 -30 20 -4 C12 -14 -4 -12 -19 -4 Z" fill="#5b3a26" strokeWidth={4} />
  return (
    <Ink>
      <rect width="400" height="400" fill={PAPER} stroke="none" />
      <Cell w={190} h={133} fill="#bfe6ff">
        <path d="M-5 111 H200 V140 H-5 Z" fill="#8fd06d" />
        <At x={98} y={90} s={0.86}>
          <Bike />
          <Limb d="M-14 -36 C-8 -22 4 -14 2 0" w={9} fill="#2f3f73" />
          <Limb d="M-14 -38 L-2 -60" w={15} fill="#ffb52e" />
          <Limb d="M-2 -58 L22 -46" w={7} fill={skin} />
          <circle cx="4" cy="-73" r="19" fill={skin} strokeWidth={4} />
          <At x={4} y={-73}>
            {hair}
            <circle cx="4" cy="-1" r="2.6" fill={INK} stroke="none" />
            <circle cx="14" cy="-1" r="2.6" fill={INK} stroke="none" />
            <path d="M3 6 Q10 13 16 5" strokeWidth={3} />
          </At>
          <path d="M-72 -30 h-16 M-70 -14 h-22 M-72 2 h-14" strokeWidth={3.5} />
        </At>
      </Cell>
      <Cell y={133} w={190} h={134} fill="#ffe08a">
        <path d="M-5 111 H200 V140 H-5 Z" fill="#8fd06d" />
        <At x={92} y={90} s={0.86}>
          <Bike stick />
          <Limb d="M-14 -36 C-8 -22 4 -14 2 0" w={9} fill="#2f3f73" />
          <Limb d="M-14 -38 L-2 -60" w={15} fill="#ffb52e" />
          <Limb d="M-2 -58 L14 -50" w={7} fill={skin} />
          <circle cx="4" cy="-73" r="19" fill={skin} strokeWidth={4} />
          <At x={4} y={-73}>
            {hair}
            <path d="M0 -6 L8 -3 M18 -6 L11 -3" strokeWidth={3} />
            <circle cx="5" cy="1" r="2.6" fill={INK} stroke="none" />
            <circle cx="14" cy="1" r="2.6" fill={INK} stroke="none" />
            <path d="M4 9 H14" strokeWidth={3} />
          </At>
          <path d="M60 -26 l10 -10 M66 -12 l14 -4 M52 -36 l4 -14" stroke="#f2384a" strokeWidth={4} />
        </At>
      </Cell>
      <Cell y={267} w={190} h={133} fill="#bfe6ff">
        <path d="M-5 104 H200 V140 H-5 Z" fill="#8fd06d" />
        <At x={140} y={86} r={-28} s={0.86}>
          <Bike stick />
        </At>
        <At x={62} y={96}>
          <Limb d="M4 0 L44 -4 L36 -26" w={11} fill="#2f3f73" />
          <Limb d="M2 0 L-18 -26" w={17} fill="#ffb52e" />
          <Limb d="M-14 -18 L30 -26" w={7} fill={skin} />
          <circle cx="-26" cy="-42" r="19" fill={skin} strokeWidth={4} />
          <At x={-26} y={-42}>
            {hair}
            <path d="M-4 -3 q4 -5 8 0 M9 -3 q4 -5 8 0" strokeWidth={3} />
            <path d="M3 5 C12 3 16 14 8 15 C0 15 -2 7 3 5 Z" fill="#6d1230" strokeWidth={3} />
          </At>
          <Sweat x={-54} y={-56} s={0.6} r={-30} />
          <Sweat x={2} y={-66} s={0.6} r={30} />
        </At>
      </Cell>
      <path d="M190 -5 V405 M-5 133 H405 M-5 267 H405" strokeWidth={6} />
    </Ink>
  )
}

/** Un ordre simple, ou vingt-cinq cartes. */
export function Pioche() {
  const colors = ['#f2384a', '#ffc42e', '#35c46a', '#3f7fe8']
  const fan = Array.from({ length: 13 }, (_, i) => i)
  return (
    <Ink>
      <rect width="400" height="400" fill="#7b5cf0" stroke="none" />
      <Rays x={300} y={170} n={22} fill="#8a6dff" />
      <g transform="rotate(-4 100 160)">
        <rect x="12" y="18" width="176" height="272" rx="20" fill="#fff" />
        <rect x="24" y="30" width="152" height="248" rx="12" fill="#221b38" strokeWidth={4} />
        {colors.map((color, i) => (
          <circle key={color} cx={76 + i * 16} cy="258" r="6" fill={color} stroke="none" />
        ))}
      </g>
      <At x={298} y={128} s={0.98}>
        <Bust skin="#c98a5b" shirt="#ff8a3d" />
        <Head skin="#c98a5b">
          <path
            d="M-47 0 C-66 -20 -58 -46 -42 -48 C-40 -70 -14 -76 0 -68 C16 -80 42 -70 44 -50 C62 -44 64 -18 47 0 C44 -16 38 -26 28 -32 C10 -26 -14 -26 -28 -32 C-38 -26 -44 -16 -47 0 Z"
            fill="#2a1d1a"
          />
          <Eyes y={-1} look={[-0.7, 0.3]} lid={0.42} skin="#c98a5b" brow={-1} browY={-22} />
          <Mouth y={33} kind="flat" />
        </Head>
      </At>
      {fan.map((i) => (
        <rect
          key={i}
          x="-19"
          y="-104"
          width="38"
          height="60"
          rx="7"
          fill={colors[(i * 3) % 4]}
          strokeWidth={4}
          transform={`translate(300 330) rotate(${(i - 6) * 13})`}
        />
      ))}
      <ellipse cx="300" cy="306" rx="46" ry="24" fill="#c98a5b" />
      <path d="M272 300 v14 M290 296 v20 M310 296 v20 M328 300 v14" strokeWidth={4} />
    </Ink>
  )
}

/** Toujours là. Toujours rien. */
export function Squelette() {
  const bone = '#f6f1e3'
  return (
    <Ink>
      <rect width="400" height="400" fill="#5d5aa8" stroke="none" />
      <circle cx="330" cy="86" r="42" fill="#fff2c4" stroke="none" />
      <circle cx="314" cy="78" r="36" fill="#5d5aa8" stroke="none" />
      <Stars list={[[40, 60, 2], [96, 120, 2], [250, 40, 2], [370, 170, 2], [30, 170, 3]]} fill="#d9d6ff" />
      <path d="M-5 322 Q200 300 405 322 V405 H-5 Z" fill="#3b3770" />
      {/* Banc */}
      <g fill="#a9683c">
        <rect x="34" y="196" width="332" height="24" rx="6" />
        <rect x="34" y="232" width="332" height="24" rx="6" />
        <path d="M66 190 V350 M334 190 V350" strokeWidth={13} />
      </g>
      {/* Squelette */}
      <path d="M200 176 V286" strokeWidth={17} />
      <path d="M200 176 V286" stroke={bone} strokeWidth={8} />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M200 ${192 + i * 19} C${168 + i * 3} ${184 + i * 19} ${158 + i * 4} ${198 + i * 19} ${164 + i * 5} ${210 + i * 19} M200 ${192 + i * 19} C${232 - i * 3} ${184 + i * 19} ${242 - i * 4} ${198 + i * 19} ${236 - i * 5} ${210 + i * 19}`}
          stroke={bone}
          strokeWidth={8}
        />
      ))}
      <g>
        <Limb d="M166 184 L142 236 L168 268" w={9} fill={bone} />
        <Limb d="M234 184 L262 232 L232 252" w={9} fill={bone} />
        <Limb d="M188 288 L152 298 L148 362" w={11} fill={bone} />
        <Limb d="M212 288 L248 298 L252 362" w={11} fill={bone} />
        <path d="M172 280 C184 268 216 268 228 280 C228 298 172 298 172 280 Z" fill={bone} />
        <path d="M148 362 h-22 M252 362 h22" strokeWidth={17} />
        <path d="M148 362 h-22 M252 362 h22" stroke={bone} strokeWidth={8} />
      </g>
      <rect x="204" y="228" width="26" height="42" rx="6" fill="#221b38" transform="rotate(-14 217 249)" />
      <rect x="209" y="234" width="16" height="28" rx="2" fill="#8fe3ff" stroke="none" transform="rotate(-14 217 249)" />
      <At x={200} y={128} r={5}>
        <path
          d="M-45 -8 C-46 -56 46 -56 45 -8 C45 12 34 20 28 24 V42 C28 50 -28 50 -28 42 V24 C-34 20 -45 12 -45 -8 Z"
          fill={bone}
        />
        <ellipse cx="-18" cy="-4" rx="12" ry="14" fill={INK} stroke="none" />
        <ellipse cx="18" cy="-4" rx="12" ry="14" fill={INK} stroke="none" />
        <path d="M0 10 L-6 20 H6 Z" fill={INK} stroke="none" />
        <path d="M-15 32 V44 M-5 32 V46 M5 32 V46 M15 32 V44 M-26 32 H26" strokeWidth={3.5} />
      </At>
      {/* Toiles d'araignée */}
      <g stroke="#e6e3ff" strokeWidth={2.5} opacity=".85">
        <path d="M238 104 L366 196 M238 104 L346 196 M238 104 L300 196 M262 122 Q264 150 254 158 M290 142 Q290 168 276 180 M320 164 Q318 184 304 194" />
        <path d="M160 116 L34 196 M160 116 L70 196 M136 132 Q134 148 142 156 M100 154 Q98 172 108 180" />
      </g>
    </Ink>
  )
}

/** Panique, calme, panique. */
export function Panique() {
  const skin = '#ffd2a8'
  const hair = (
    <path
      d="M-45 -8 C-54 -58 -26 -70 2 -68 C36 -70 54 -46 46 -4 L36 -22 C14 -36 -18 -32 -34 -26 Z"
      fill="#3d2a5c"
    />
  )
  return (
    <Ink>
      <rect width="400" height="400" fill={PAPER} stroke="none" />
      <Cell x={236} w={164} h={133} fill="#ff5d4d">
        <Rays x={82} y={70} r={170} n={16} fill="#ff7a66" />
        <At x={82} y={70} s={0.94}>
          <Bust skin={skin} shirt="#35c46a" />
          <Head skin={skin}>
            {hair}
            <Eyes y={-2} r={14} look={[0, 0]} brow={-7} browY={-24} />
            <Mouth y={35} s={0.9} kind="wave" />
          </Head>
          <Sweat x={-60} y={-24} r={-24} />
          <Sweat x={62} y={-20} r={24} />
        </At>
      </Cell>
      <Cell x={236} y={133} w={164} h={134} fill="#8fd8f5">
        <At x={82} y={72} s={0.94}>
          <Bust skin={skin} shirt="#35c46a" />
          <Head skin={skin}>
            {hair}
            <Shut y={2} brow={-3} browY={-16} />
            <Mouth y={27} kind="smile" />
            <circle cx="-31" cy="20" r="7" fill="#ff9d8a" stroke="none" />
            <circle cx="31" cy="20" r="7" fill="#ff9d8a" stroke="none" />
          </Head>
        </At>
      </Cell>
      <Cell x={236} y={267} w={164} h={133} fill="#c21836">
        <Rays x={82} y={70} r={170} n={20} fill="#e02a48" />
        <At x={82} y={68} s={0.98}>
          <Bust skin="#ff9f8a" shirt="#35c46a" />
          <Head skin="#ff9f8a">
            <path
              d="M-47 -2 L-66 -26 L-46 -30 L-58 -58 L-30 -48 L-26 -76 L-4 -56 L14 -80 L24 -52 L52 -62 L46 -34 L66 -30 L47 -2 L36 -24 C14 -36 -18 -34 -34 -26 Z"
              fill="#3d2a5c"
            />
            <Eyes y={-2} r={16} gap={20} look={[0, 0]} brow={-9} browY={-27} />
            <Mouth y={34} s={0.94} kind="shout" />
          </Head>
          <Sweat x={-68} y={0} r={-40} />
          <Sweat x={70} y={2} r={40} />
        </At>
      </Cell>
      <path d="M236 -5 V405 M-5 133 H405 M-5 267 H405" strokeWidth={6} />
    </Ink>
  )
}

/** L'index sur la tempe, l'air d'avoir tout compris. */
export function Malin() {
  const skin = '#a5683f'
  return (
    <Ink>
      <rect width="400" height="400" fill="#d9c3a5" stroke="none" />
      <path d="M0 0 H400 V270 H0 Z" fill="#cbb08c" stroke="none" />
      <path d="M26 30 H150 V214 H26 Z M262 30 H382 V214 H262 Z" fill="#e8d8bd" stroke="none" />
      <path d="M88 30 V214 M26 120 H150 M322 30 V214 M262 120 H382" stroke="#cbb08c" strokeWidth={9} />
      <At x={196} y={196} s={1.42}>
        <Bust skin={skin} shirt="#2b2f45">
          <path d="M-22 84 L-6 142 V260 M22 84 L6 142 V260" strokeWidth={4} />
          <path d="M-20 86 L0 128 L20 86 Z" fill="#fff" />
        </Bust>
        <path d="M-18 46 V80 Q0 100 18 80 V46 Z" fill={skin} />
        <Head skin={skin}>
          <path
            d="M-45 -10 C-52 -56 -24 -70 0 -69 C28 -70 54 -52 45 -10 C40 -26 34 -34 24 -38 C6 -44 -12 -44 -28 -36 C-38 -30 -42 -20 -45 -10 Z"
            fill="#1f1726"
          />
          <path d="M-43 12 C-40 46 -20 57 0 57 S40 46 43 12 C36 22 28 18 20 16 C8 10 -8 10 -20 16 C-28 18 -36 22 -43 12 Z" fill="#1f1726" />
          <Eyes y={-7} look={[0.9, 0.1]} lid={0.36} skin={skin} brow={3} browY={-22} />
          <Mouth y={28} s={0.8} kind="grin" />
        </Head>
        <Limb d="M86 190 C124 128 122 66 96 20" w={30} fill="#2b2f45" />
        <At x={86} y={2} r={12} flip s={0.8}>
          <Pointing skin={skin} />
        </At>
      </At>
    </Ink>
  )
}
