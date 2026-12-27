import { describe, expect, it } from 'vitest'
import { int, pick, seeded } from '@/core/random'
import { Bench, makePlayers } from '../testing'
import { engine, FLEETS, gridSize, POINTS, type NavalConfig } from './engine'
import { cellName, cellsOf, isFleet, openSpots, radarZone, randomFleet, type Ship } from './geometry'

const config: NavalConfig = {
  format: 'arene',
  tempo: 'tour',
  volley: 'un',
  fleet: 'legere',
  size: 8,
  radar: true,
  storm: false,
  seconds: 0,
  goal: 'survie',
}

const bench = (
  patch: Partial<NavalConfig> = {},
  count = 3,
  mode: 'online' | 'local' = 'online',
  seed = 1,
) => new Bench(engine, { players: makePlayers(count), config: { ...config, ...patch }, mode, seed })
type B = ReturnType<typeof bench>

const row = (line: number, column = 0): Ship[] => [
  { at: line * 8 + column, len: 3, down: false },
  { at: line * 8 + column + 3, len: 2, down: false },
  { at: line * 8 + column + 5, len: 2, down: false },
]

/** Place j1 sur la ligne 1, j2 sur la ligne 2… et fait tirer dans l'ordre des noms. */
function deploy(b: B, fleets: Record<string, Ship[]> = {}) {
  b.match.data = { ...b.match.data, state: { ...b.state, crew: [...b.state.crew].sort() } as never }
  for (const [i, id] of b.state.crew.entries()) {
    expect(b.act(id, { type: 'placer', ships: fleets[id] ?? row(i), ready: true })).toBe(true)
  }
}

const tir = (b: B, by: string, cell: number) => b.act(by, { type: 'tirer', cell })
const last = (b: B) => b.state.shots.at(-1)!

describe('géométrie de la mer', () => {
  it('nomme les cases comme sur un plateau', () => {
    expect(cellName(0, 10)).toBe('A1')
    expect(cellName(63, 10)).toBe('D7')
    expect(cellName(195, 14)).toBe('N14')
  })

  it('refuse une flotte qui déborde, se chevauche ou n’est pas complète', () => {
    const lengths = FLEETS.legere
    expect(isFleet(row(0), lengths, 8)).toBe(true)
    // Débordement à droite : le bateau continuerait sur la ligne suivante.
    expect(isFleet([{ at: 6, len: 3, down: false }, ...row(2).slice(1)], lengths, 8)).toBe(false)
    expect(isFleet([{ at: 48, len: 3, down: true }, ...row(2).slice(1)], lengths, 8)).toBe(false)
    expect(isFleet([row(0)[0]!, { at: 2, len: 2, down: true }, row(0)[2]!], lengths, 8)).toBe(false)
    expect(isFleet(row(0).slice(1), lengths, 8)).toBe(false)
    expect(isFleet([{ at: -1, len: 3, down: true }, ...row(0).slice(1)], lengths, 8)).toBe(false)
    expect(isFleet([{ at: 0.5, len: 3, down: true }, ...row(2).slice(1)], lengths, 8)).toBe(false)
  })

  it('sait toujours placer une flotte au hasard', () => {
    const rng = seeded(4)
    for (const lengths of Object.values(FLEETS)) {
      for (const size of [8, 14]) {
        for (let i = 0; i < 60; i++) expect(isFleet(randomFleet(rng, lengths, size), lengths, size)).toBe(true)
      }
    }
    expect(openSpots(3, [], 8)).toHaveLength(2 * 6 * 8)
  })

  it('rogne le radar au bord de la grille', () => {
    expect(radarZone(0, 8)).toEqual([0, 1, 8, 9])
    expect(radarZone(9, 8)).toHaveLength(9)
    expect(radarZone(7, 8)).toEqual([6, 7, 14, 15])
  })
})

describe('Bataille Navale', () => {
  it('agrandit la mer avec le nombre de joueurs', () => {
    const auto = { ...config, size: 0, fleet: 'normale' as const }
    expect([2, 3, 4, 5, 6, 8].map((count) => gridSize(auto, count))).toEqual([8, 8, 10, 10, 10, 12])
    expect(gridSize({ ...auto, size: 10 }, 8)).toBe(10)
  })

  it('attend que tout le monde ait placé une flotte valable', () => {
    const b = bench()
    for (const id of b.state.crew) expect(isFleet(b.state.fleets[id]!, FLEETS.legere, 8)).toBe(true)
    const bad = [{ at: 7, len: 3, down: false }, ...row(1).slice(1)]
    expect(b.act('j1', { type: 'placer', ships: bad, ready: true })).toBe(false)
    expect(b.act('j1', { type: 'placer', ships: 'tout' as never, ready: true })).toBe(false)
    b.act('j1', { type: 'placer', ships: row(1), ready: false })
    expect(b.view('j1').mine).toEqual({ ships: row(1), ready: false, out: false })
    b.act('j1', { type: 'placer', ships: row(1), ready: true })
    b.act('j2', { type: 'placer', ships: row(2), ready: true })
    expect(b.view().waiting).toEqual(['j3'])
    b.host({ type: 'force' })
    expect(b.state.phase).toBe('tir')
  })

  it('ne tire qu’à son tour, sur une case encore vierge', () => {
    const b = bench()
    deploy(b)
    expect(tir(b, 'j2', 60)).toBe(false)
    expect(tir(b, 'j1', 60)).toBe(true)
    expect(last(b)).toMatchObject({ by: 'j1', cell: 60, hits: [] })
    expect(tir(b, 'j2', 60)).toBe(false)
    for (const cell of [-1, 64, 1.5, '3' as never]) expect(tir(b, 'j2', cell)).toBe(false)
    expect(tir(b, 'j2', 61)).toBe(true)
    expect(b.view().shooter).toBe('j3')
  })

  it('compte les touches et les coulés, sans dévoiler le type du bateau touché', () => {
    const b = bench({}, 2)
    deploy(b)
    tir(b, 'j1', 11)
    expect(b.view('j1').last).toEqual([{ cell: 11, by: 'j1', hits: [{ player: 'j2', sunk: 0 }] }])
    expect(b.view('j1').wrecks).toEqual([])
    tir(b, 'j2', 60)
    tir(b, 'j1', 12)
    expect(b.view('j1').last[0]!.hits).toEqual([{ player: 'j2', sunk: 2 }])
    expect(b.view('j1').marks).toEqual({ 11: ['j2'], 12: ['j2'], 60: [] })
    expect(b.view('j1').wrecks).toEqual([{ at: 11, len: 2, down: false, player: 'j2' }])
    expect(b.view().crew[1]).toMatchObject({ id: 'j2', ships: [true, false, true], out: false })
    expect(b.state.gained.j1).toBe(2 * POINTS.touche + POINTS.coule)
    expect(b.state.tally.j1).toEqual({ shots: 2, hits: 2, sunk: 1 })
  })

  it('touché, on rejoue : trois tirs au plus', () => {
    const b = bench({ volley: 'rejoue' })
    deploy(b)
    tir(b, 'j1', 8)
    expect(b.view()).toMatchObject({ shooter: 'j1', left: 1 })
    tir(b, 'j1', 9)
    tir(b, 'j1', 10)
    expect(b.view().shooter).toBe('j2')
    tir(b, 'j2', 60)
    expect(b.view().shooter).toBe('j3')
  })

  it('un obus touche tous les bateaux de sa case, même celui du tireur', () => {
    const b = bench({}, 3)
    // j1 et j2 se superposent exactement.
    deploy(b, { j2: row(0) })
    tir(b, 'j3', 0)
    expect(b.state.shots).toHaveLength(0)
    tir(b, 'j1', 0)
    expect(last(b).hits.map((hit) => hit.player)).toEqual(['j1', 'j2'])
    // Sa propre coque ne rapporte rien.
    expect(b.state.gained).toEqual({ j1: POINTS.touche })
    tir(b, 'j2', 60)
    tir(b, 'j3', 1)
    expect(b.state.gained.j3).toBe(2 * POINTS.touche)
  })

  it('élimine, saute les tours des coulés et couronne le dernier à flot', () => {
    const b = bench({ fleet: 'legere' }, 3)
    deploy(b)
    const order = [8, 9, 10, 11, 12, 13, 14]
    for (const [i, cell] of order.entries()) {
      tir(b, 'j1', cell)
      if (i < order.length - 1) tir(b, 'j2', 40 + i)
      tir(b, 'j3', 48 + i)
    }
    // j2 a coulé : j3 a repris la main juste après j1.
    expect(b.view().crew[1]!.out).toBe(true)
    expect(b.view().shooter).toBe('j1')
    // L'éliminé voit désormais toutes les flottes, pas les autres.
    expect(b.view('j2').fleets?.j3).toEqual(row(2))
    expect(b.view('j1').fleets).toBeNull()
    expect(tir(b, 'j2', 63)).toBe(false)
    for (const [i, cell] of [16, 17, 18, 19, 20, 21, 22].entries()) {
      tir(b, 'j1', cell)
      if (i < 6) tir(b, 'j3', 56 + i)
    }
    expect(b.state.phase).toBe('bilan')
    b.wait(3_000)
    expect(b.state.phase).toBe('fin')
    const view = b.view()
    expect(view.winners).toEqual(['j1'])
    expect(view.ranking).toEqual([['j1'], ['j3'], ['j2']])
    expect(view.scores.j1).toBe(14 * POINTS.touche + 6 * POINTS.coule + POINTS.survie)
    expect(view.fleets?.j1).toEqual(row(0))
  })

  it('aux points, le meilleur tireur gagne même coulé', () => {
    const b = bench({ goal: 'points' }, 2)
    deploy(b)
    b.match.data = {
      ...b.match.data,
      state: { ...b.state, gained: { j2: 40 } } as never,
    }
    for (const [i, cell] of [8, 9, 10, 11, 12, 13, 14].entries()) {
      tir(b, 'j1', cell)
      if (i < 6) tir(b, 'j2', 40 + i)
    }
    b.wait(3_000)
    expect(b.view().winners).toEqual(['j2'])
    expect(b.view().ranking).toEqual([['j2'], ['j1']])
  })

  it('garde les flottes adverses secrètes', () => {
    const b = bench({ tempo: 'salve' })
    deploy(b)
    b.act('j1', { type: 'tirer', cell: 33 })
    for (const viewer of ['j2', null]) {
      const view = b.view(viewer)
      expect(view.fleets).toBeNull()
      expect(view.myAim).toBeNull()
      expect(JSON.stringify(view)).not.toContain('33')
    }
    expect(b.view('j1').myAim).toEqual({ cell: 33, radar: false })
    expect(b.view().waiting).toEqual(['j2', 'j3'])
  })

  it('en salve, tous les tirs tombent ensemble', () => {
    const b = bench({ tempo: 'salve' })
    deploy(b)
    b.act('j1', { type: 'tirer', cell: 16 })
    // On peut encore changer d'avis tant que les autres visent.
    b.act('j1', { type: 'tirer', cell: 8 })
    b.act('j2', { type: 'tirer', cell: 8 + 40 })
    expect(b.state.shots).toHaveLength(0)
    b.act('j3', { type: 'tirer', cell: 8 })
    expect(b.state.phase).toBe('bilan')
    expect(b.state.shots.map(({ by, n, hits }) => [by, n, hits.length])).toEqual([
      ['j1', 1, 1],
      ['j2', 1, 0],
      ['j3', 1, 1],
    ])
    expect(b.state.gained).toEqual({ j1: 1, j2: 0, j3: 1 })
    b.wait(5_000)
    expect(b.view()).toMatchObject({ phase: 'visee', n: 2 })
  })

  it('départage ceux qui coulent dans la même salve', () => {
    const b = bench({ tempo: 'salve' }, 2)
    deploy(b)
    for (let i = 0; i < 7; i++) {
      b.act('j1', { type: 'tirer', cell: 8 + i })
      b.act('j2', { type: 'tirer', cell: i })
      b.wait(6_000)
    }
    expect(b.view()).toMatchObject({ phase: 'fin', winners: ['j1', 'j2'], ranking: [['j1', 'j2']] })
  })

  it('le radar compte en privé, une seule fois, et coûte un tir', () => {
    const b = bench()
    deploy(b)
    tir(b, 'j1', 60)
    b.act('j2', { type: 'radar', cell: 9 })
    // Neuf cases balayées, dont trois à j1 et trois à j3. Les siennes ne comptent pas.
    expect(b.view('j2').radar).toEqual({ cell: 9, count: 6 })
    expect(b.view('j1').radar).toBeNull()
    expect(b.view().crew[1]!.radar).toBe(false)
    expect(b.view().shooter).toBe('j3')
    tir(b, 'j3', 61)
    tir(b, 'j1', 62)
    expect(b.act('j2', { type: 'radar', cell: 20 })).toBe(false)
    expect(bench({ radar: false }).view('j1').canRadar).toBe(false)
  })

  it('lève la tempête quand la partie s’éternise', () => {
    const b = bench({ storm: true, tempo: 'salve', size: 14 }, 2)
    for (const id of b.state.crew) b.act(id, { type: 'placer', ships: b.state.fleets[id]!, ready: true })
    while (b.state.n < 10) {
      expect(b.view().bolts).toBe(0)
      b.host({ type: 'force' })
    }
    expect(b.view()).toMatchObject({ phase: 'visee', bolts: 2 })
    const before = { ...b.state.gained }
    b.host({ type: 'force' })
    const bolts = b.view().last.filter(({ by }) => by === null)
    expect(bolts).toHaveLength(2)
    // Ses dégâts comptent, mais personne n'en tire de points.
    const scored = b.view().last.filter(({ by, hits }) => by && hits.length > 0).length
    const total = (scores: Record<string, number>) => Object.values(scores).reduce((sum, value) => sum + value, 0)
    if (scored === 0) expect(total(b.state.gained)).toBe(total(before))
    expect(Object.values(b.state.tally).reduce((sum, { shots }) => sum + shots, 0)).toBe(20)
    expect(b.state.shots).toHaveLength(22)
  })

  it('tire au hasard pour un retardataire, sans viser ses propres bateaux', () => {
    const b = bench({ seconds: 15 })
    deploy(b)
    expect(b.state.endsAt).toBe(b.now + 15_000)
    b.wait(15_500)
    expect(b.state.shots).toHaveLength(0)
    b.wait(1_000)
    expect(last(b).by).toBe('j1')
    for (let i = 0; i < 12; i++) b.wait(16_500)
    for (const { by, hits } of b.state.shots) expect(hits.map((hit) => hit.player)).not.toContain(by)
    const salvo = bench({ tempo: 'salve' })
    deploy(salvo)
    salvo.act('j1', { type: 'tirer', cell: 63 })
    salvo.host({ type: 'force' })
    expect(salvo.state.shots.map((shot) => shot.by)).toEqual(['j1', 'j2', 'j3'])
  })

  it('en 1 téléphone, laisse lire le résultat avant de passer l’appareil', () => {
    const b = bench({ volley: 'trois', tempo: 'salve' }, 2, 'local')
    const [first, second] = b.state.crew as [string, string]
    expect(b.match.handoff()).toMatchObject({ to: first, key: `pose:0:${first}` })
    b.act(first, { type: 'placer', ships: row(0), ready: true })
    b.act(second, { type: 'placer', ships: row(1), ready: true })
    // Pas de salve sur un seul téléphone.
    expect(b.view(first)).toMatchObject({ phase: 'tir', tempo: 'tour', shooter: first, left: 3 })
    const { key } = b.match.handoff()!
    tir(b, first, 60)
    tir(b, first, 8)
    tir(b, first, 61)
    expect(b.state.phase).toBe('bilan')
    expect(b.match.handoff()?.key).toBe(key)
    b.wait(60_000)
    expect(b.state.phase).toBe('bilan')
    b.act(first, { type: 'suite' }, true)
    expect(b.match.handoff()?.to).toBe(second)
  })

  it('en 1 téléphone chronométré, le temps part quand le tireur a l’appareil', () => {
    const b = bench({ seconds: 15 }, 2, 'local')
    for (const id of b.state.crew) b.act(id, { type: 'placer', ships: b.state.fleets[id]!, ready: true })
    b.wait(60_000)
    expect(b.state.shots).toHaveLength(0)
    b.act(b.view().shooter, { type: 'taken' })
    b.wait(16_500)
    expect(b.state).toMatchObject({ phase: 'bilan', shots: [{ n: 1 }] })
  })

  it('le tournoi enchaîne les duels jusqu’au champion', () => {
    for (const count of [3, 4, 5, 8]) {
      const b = bench({ format: 'tournoi', volley: 'trois' }, count, 'local', count)
      play(b, count)
      const view = b.view()
      expect(view.phase).toBe('fin')
      expect(view.duel).toMatchObject({ index: count - 1, total: count - 1 })
      expect(view.winners).toHaveLength(1)
      expect(view.ranking.flat().sort()).toEqual([...b.state.ids].sort())
      expect(view.ranking.every((group) => group.length === 1)).toBe(true)
    }
  })
})

/** Joue au hasard jusqu'à la fin, en vérifiant l'essentiel à chaque pas. */
function play(b: B, seed: number) {
  const rng = seeded(seed)
  for (let step = 0; step < 6_000 && b.state.phase !== 'fin'; step++) {
    const view = b.view()
    const { size } = b.state
    if (view.phase === 'bilan' || view.phase === 'duel') {
      b.host({ type: 'suite' })
    } else if (view.phase === 'placement') {
      const by = view.waiting[0]!
      b.act(by, { type: 'placer', ships: randomFleet(rng, view.lengths, size), ready: true })
    } else {
      const by = pick(rng, view.waiting)
      const type = view.crew.find(({ id }) => id === by)!.radar && rng() < 0.1 ? 'radar' : 'tirer'
      b.act(by, { type, cell: int(rng, 0, size * size - 1) })
    }
  }
  const fired = b.state.shots.map(({ cell, n }) => `${cell}:${n}`)
  expect(new Set(b.state.shots.map(({ cell }) => cell)).size).toBeGreaterThanOrEqual(
    b.state.config.tempo === 'salve' ? 1 : fired.length,
  )
}

describe('parties complètes au hasard', () => {
  const cases = [2, 3, 5, 8].flatMap((count) =>
    (['tour', 'salve'] as const).flatMap((tempo) =>
      (['survie', 'points'] as const).map((goal) => ({ count, tempo, goal })),
    ),
  )
  it.each(cases)('$count joueurs, $tempo, $goal', ({ count, tempo, goal }) => {
    for (let seed = 1; seed <= 6; seed++) {
      const b = bench(
        { tempo, goal, size: 0, volley: 'rejoue', fleet: 'normale', storm: seed > 3 },
        count,
        'online',
        seed,
      )
      play(b, seed)
      const view = b.view()
      expect(view.phase).toBe('fin')
      expect(view.winners.length).toBeGreaterThan(0)
      expect(view.ranking.flat().sort()).toEqual([...b.state.ids].sort())
      // Un joueur est éliminé si, et seulement si, toute sa flotte est au fond. Sans
      // aucun survivant, les meilleurs tireurs de la dernière salve sont repêchés.
      const fired = new Set(b.state.shots.map(({ cell }) => cell))
      const floating = b.state.ids.filter((id) =>
        b.state.fleets[id]!.some((ship) => cellsOf(ship, view.size).some((cell) => !fired.has(cell))),
      )
      expect(floating.length).toBeLessThanOrEqual(1)
      for (const { id, out } of view.crew) {
        if (floating.length > 0) expect(out).toBe(!floating.includes(id))
      }
    }
  })
})
