import type { Player, PlayerId } from '@/core/engine'
import { findPlayer } from '@/core/players'
import { GAMES } from '@/games/registry'
import { face, heading, heightOf, linesOf, note, panel, ranking, winners, write, type TextStyle } from '@/lib/cardBlocks'
import { INK, type Block, type Card, type Pen } from '@/lib/exportCard'
import type { InsightRecap, Revelation } from './souvenir'

const GAME = GAMES.insight
const ASKED: TextStyle = { size: 25, weight: 500, color: INK.soft, max: 2 }
const ANSWER: TextStyle = { size: 36, weight: 800, max: 3 }
const TOLD: TextStyle = { size: 24, weight: 700, max: 2 }
const FACE = 74
const PAD = 24

/** Une révélation : la question, la réponse, et qui l'avait vue venir. */
function revelation({ question, answer, caption, who }: Revelation, players: readonly Player[]): Block {
  const people = who.slice(0, 2).map((id) => findPlayer(players, id))
  const left = PAD + FACE + (people.length - 1) * 34 + 20
  const parts = (pen: Pen, width: number) => ({
    asked: linesOf(pen, question, width - left - PAD, ASKED),
    said: linesOf(pen, answer, width - left - PAD, ANSWER),
    told: linesOf(pen, caption, width - left - PAD, TOLD),
  })
  return {
    height(pen, width) {
      const { asked, said, told } = parts(pen, width)
      return PAD * 1.6 + heightOf(asked, ASKED) + 4 + heightOf(said, ANSWER) + 6 + heightOf(told, TOLD)
    },
    paint(pen, width, height) {
      const { asked, said, told } = parts(pen, width)
      panel(pen, 0, 0, width, height)
      people.forEach((player, i) => face(pen, player, PAD + i * 34, (height - FACE) / 2, FACE))
      let y = PAD * 0.8
      write(pen, asked, left, y, ASKED)
      y += heightOf(asked, ASKED) + 4
      write(pen, said, left, y, ANSWER)
      y += heightOf(said, ANSWER) + 6
      write(pen, told, left, y, { ...TOLD, color: pen.accent })
    },
  }
}

export function insightCard(recap: InsightRecap, players: readonly Player[]): Card {
  const person = (id: PlayerId) => findPlayer(players, id)
  const { revelations, duo, standings } = recap
  const few = revelations.length < 3
  const roomy = revelations.length !== 2 && revelations.length < 4 && recap.winners.length > 0
  return {
    game: GAME,
    shape: few && standings.length <= 8 ? 'carre' : 'vertical',
    players: standings.map(({ id }) => person(id)),
    blocks: [
      heading(GAME.name, revelations.length > 0 ? 'Révélations de la partie' : recap.headline, revelations.length > 0 ? recap.headline : ''),
      ...(roomy ? [winners(recap.winners.map(person))] : []),
      ...revelations.map((item) => revelation(item, players)),
      ...(duo ? [note(duo)] : []),
      ranking(
        standings.map(({ id, rank, points }) => ({
          rank,
          player: person(id),
          value: `${points} pt${points > 1 ? 's' : ''}`,
        })),
      ),
    ],
  }
}
