import { describe, expect, it } from 'vitest'
import { normalize } from '@/core/text'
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
})
