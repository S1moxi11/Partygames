import { create } from 'zustand'
import type { BaseView, Handoff, Player, PlayerId, Scores } from '@/core/engine'
import { Match, type MatchData } from '@/core/match'
import { loadGame } from '@/games/registry'
import type { GameId } from '@/games/types'
import { load, remove, save } from '@/lib/storage'
import { deckMemory } from './settings'

/** Partie sur un seul téléphone. */
interface LocalStore {
  match: Match | null
  view: BaseView | null
  handoff: Handoff | null
  /** Joueur qui a confirmé tenir l'appareil. `null` : écran pour toute la tablée. */
  holder: PlayerId | null
}

type AllScores = Partial<Record<GameId, Scores>>

interface Saved {
  data: MatchData
  round: number
  savedAt: number
}

const services = { memory: deckMemory }
/** Au-delà, on considère que c'est une autre soirée. */
const EVENING = 12 * 3_600_000

export const useLocal = create<LocalStore>(() => ({
  match: null,
  view: null,
  handoff: null,
  holder: null,
}))

let round = 1
let taken: string | null = null
let timer: ReturnType<typeof setInterval> | undefined

const stepKey = (match: Match, handoff: Handoff) => `${match.data.n}/${handoff.key}`

function publish(match: Match): void {
  const handoff = match.handoff()
  const holder = handoff && taken === stepKey(match, handoff) ? handoff.to : null
  useLocal.setState({ match, handoff, holder, view: match.view(holder) })
}

function persist(match: Match): void {
  save('local', { data: match.data, round, savedAt: Date.now() } satisfies Saved)
}

function run(match: Match): void {
  taken = null
  clearInterval(timer)
  timer = setInterval(() => {
    if (match.tick()) {
      publish(match)
      persist(match)
    }
  }, 100)
  publish(match)
  persist(match)
}

function readScores(): AllScores {
  const saved = load<{ scores: AllScores; savedAt: number }>('scores-local')
  return saved && Date.now() - saved.savedAt < EVENING ? saved.scores : {}
}

function keepScores(match: Match): void {
  const scores = { ...readScores(), [match.data.game]: match.scores }
  save('scores-local', { scores, savedAt: Date.now() })
}

export function localScores(game: GameId): Scores {
  return readScores()[game] ?? {}
}

export function resetLocalScores(game: GameId): void {
  save('scores-local', { scores: { ...readScores(), [game]: {} }, savedAt: Date.now() })
}

export async function startLocal(game: GameId, config: unknown, players: Player[]): Promise<void> {
  const module = await loadGame(game)
  round = 1
  run(
    Match.start(
      module,
      services,
      { game, n: Date.now(), mode: 'local', players, config },
      { scores: localScores(game), round },
    ),
  )
}

export function savedLocal(): { game: GameId; players: Player[] } | null {
  const saved = load<Saved>('local')
  if (!saved || Date.now() - saved.savedAt > EVENING) return null
  return { game: saved.data.game, players: saved.data.players }
}

/** Reprend la partie après un rechargement. Le téléphone repasse par l'écran d'attente. */
export async function resumeLocal(): Promise<boolean> {
  if (useLocal.getState().match) return true
  const saved = load<Saved>('local')
  if (!saved || Date.now() - saved.savedAt > EVENING) return false
  const module = await loadGame(saved.data.game)
  if (module.outdated?.(saved.data.state)) {
    remove('local')
    return false
  }
  round = saved.round
  run(new Match(module, services, saved.data))
  return true
}

export function sendLocal(action: unknown): void {
  const { match, holder } = useLocal.getState()
  if (!match?.dispatch(action, holder, true)) return
  publish(match)
  persist(match)
}

/** La bonne personne a le téléphone en main : on peut montrer son écran. */
export function takePhone(): void {
  const { match, handoff } = useLocal.getState()
  if (!match || !handoff) return
  taken = stepKey(match, handoff)
  match.dispatch({ type: 'taken' }, handoff.to, true)
  publish(match)
  persist(match)
}

export function replayLocal(): void {
  const { match } = useLocal.getState()
  if (!match) return
  const { game, players, config } = match.data
  keepScores(match)
  round += 1
  run(
    Match.start(
      match.module,
      services,
      { game, n: Date.now(), mode: 'local', players, config },
      { scores: match.scores, round },
    ),
  )
}

export function stopLocal(): void {
  const { match } = useLocal.getState()
  if (match) keepScores(match)
  clearInterval(timer)
  remove('local')
  useLocal.setState({ match: null, view: null, handoff: null, holder: null })
}
