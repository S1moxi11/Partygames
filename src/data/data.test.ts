import { describe, expect, it } from 'vitest'
import { fillBlanks } from '@/core/french'
import { normalize } from '@/core/text'
import blancManger from './blanc-manger.json'
import bombe from './bombe.json'
import fauxArtiste from './faux-artiste.json'
import gages from './gages.json'
import insight from './insight.json'
import loupGarou from './loup-garou.json'
import meme from './meme.json'
import petitBac from './petit-bac.json'
import quiPourrait from './qui-pourrait.json'
import telephone from './telephone-dessine.json'
import timesUp from './times-up.json'
import undercover from './undercover.json'

const phrases = (mood: string) =>
  telephone.filter(({ ambiance }) => ambiance === mood).map(({ texte }) => texte)

const lists: Record<string, string[]> = {
  undercover: undercover.flatMap((theme) => theme.paires.map((pair) => pair.join(' / '))),
  'faux-artiste': fauxArtiste.flatMap((topic) => topic.sujets),
  'times-up': timesUp.flatMap((theme) => theme.cartes),
  'qui-pourrait': Object.values(quiPourrait).flat(),
  bombe: Object.values(bombe).flat(),
  gages,
  'telephone-dessine (fun)': phrases('fun'),
  'telephone-dessine (hot)': phrases('hot'),
  'petit-bac': petitBac.categories,
  insight: insight.map(({ texte }) => texte),
  'blanc-manger (bleues)': blancManger.bleues.map(({ texte }) => texte),
  'blanc-manger (blanches)': blancManger.blanches.map(({ texte }) => texte),
  'meme (thèmes)': meme.themes,
  'meme (idées)': [...meme.situations, ...meme.etiquettes, ...meme.repliques],
  'loup-garou': [
    ...loupGarou.reves,
    ...loupGarou.relances,
    ...loupGarou.aubes,
    ...Object.values(loupGarou.epilogues).flat(),
  ],
}

describe('bases de données', () => {
  it.each(Object.entries(lists))('%s : au moins 80 entrées, sans doublon', (name, items) => {
    expect(items.length).toBeGreaterThanOrEqual(80)
    // Les syllabes de la bombe se répètent volontairement d'une épreuve à l'autre.
    const unique = new Set(items.map((item) => normalize(item)))
    if (name !== 'bombe') expect(items.length - unique.size).toBe(0)
    for (const item of items) expect(item).toBe(item.trim())
  })

  it('chaque paire d’Undercover oppose deux mots différents', () => {
    for (const { paires } of undercover) {
      for (const pair of paires) {
        expect(pair).toHaveLength(2)
        expect(normalize(pair[0]!)).not.toBe(normalize(pair[1]!))
      }
    }
  })

  it('Insight : chaque ambiance nourrit chaque épreuve, et les portraits nomment quelqu’un', () => {
    for (const mood of ['chill', 'fun', 'profond', 'soiree']) {
      for (const kind of ['toi', 'nom', 'qui']) {
        const found = insight.filter(({ ambiance, type }) => ambiance === mood && type === kind)
        expect(found.length, `${mood} ${kind}`).toBeGreaterThanOrEqual(10)
      }
    }
    for (const { type, texte } of insight) expect(texte.includes('{nom}')).toBe(type === 'nom')
  })

  it('utilise l’apostrophe typographique partout', () => {
    for (const items of Object.values(lists)) {
      for (const item of items) expect(item).not.toContain("'")
    }
  })

  it('Blanc-Manger Coco : assez de cartes dans chaque ambiance', () => {
    const count = (cards: { ambiance: string }[], moods: string[]) =>
      cards.filter(({ ambiance }) => moods.includes(ambiance)).length
    const { bleues, blanches } = blancManger
    expect(count(bleues, ['fun', 'sage'])).toBeGreaterThanOrEqual(80)
    expect(count(blanches, ['fun', 'sage'])).toBeGreaterThanOrEqual(200)
    expect(count(bleues, ['fun', 'hot'])).toBeGreaterThanOrEqual(80)
    expect(count(blanches, ['fun', 'hot'])).toBeGreaterThanOrEqual(200)
    // Douze joueurs, dix cartes chacun : il doit encore rester de quoi piocher.
    expect(count(blanches, ['fun'])).toBeGreaterThanOrEqual(240)
    expect(count([...bleues, ...blanches], ['fun', 'sage', 'hot'])).toBe(bleues.length + blanches.length)
  })

  it('Blanc-Manger Coco : ni famille ni enfance dans le mélange 18+', () => {
    const family =
      /(?<!\p{L})(enfants?|enfance|bébés?|gamine?s?|ados?|écoles?|mère|père|parents|famille|mamie|papi|papa|maman|tonton|cousine?s?|frères?|sœurs?|petits-enfants)(?!\p{L})/iu
    const mixed = [...blancManger.bleues, ...blancManger.blanches].filter(
      ({ ambiance }) => ambiance !== 'sage',
    )
    expect(mixed.filter(({ texte }) => family.test(texte))).toEqual([])
  })

  it('Blanc-Manger Coco : toute blanche entre dans toute bleue sans faute de liaison', () => {
    const clash = /(?:^|[\s’])(?:(?:de|à) les?|de des|(?:de|que) une?) /i
    for (const { texte: blue } of blancManger.bleues) {
      const holes = blue.split('___').length - 1
      expect([1, 2]).toContain(holes)
      for (const { texte: card } of blancManger.blanches) {
        const pieces = fillBlanks(blue, Array<string>(holes).fill(card))
        // 78 000 paires : un `expect` par paire prendrait l'essentiel du temps.
        const fail = (why: string) => {
          throw new Error(`${why} : « ${pieces.map((p) => p.text).join('')} »`)
        }
        if (pieces.filter(({ blank }) => blank !== null).length !== holes) fail('trous mal remplis')
        pieces.forEach(({ text, blank }, i) => {
          // Seule la jonction compte : quelques lettres de part et d'autre.
          const joint = blank === null ? '' : pieces[i - 1]!.text.slice(-6) + text.slice(0, 5)
          if (clash.test(joint)) fail('faute de liaison')
        })
      }
    }
  })
})
