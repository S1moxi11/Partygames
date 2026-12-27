import { describe, expect, it } from 'vitest'
import data from '@/data/meme.json'
import { captionOf, letter, SMALLEST, STYLES, type Measure } from './lettering'
import { SIZE, TEMPLATES, templateOf, type Template, type Zone } from './templates'

/** Largeurs moyennes mesurées dans le navigateur, par signe et à la taille 1. */
const measure: Measure = (text, look) => text.length * (look === 'choc' ? 0.45 : 0.56)
/** Pire cas : rien que des W. */
const widest: Measure = (text, look) => text.length * (look === 'choc' ? 0.72 : 0.92)

const all: readonly Template[] = TEMPLATES
const zones = all.flatMap(({ id, zones }) => zones.map((zone) => [`${id}, ${zone.nom}`, zone] as const))

const height = (zone: Zone, count: number, size: number) => count * STYLES[zone.look].line * size

describe('légendes : mise en page', () => {
  it.each(zones)('%s : la légende la plus longue tient dans la zone', (_, zone) => {
    const sentence = 'Quand tu réponds à tout le monde sauf à la seule personne concernée'
    const text = sentence.slice(0, zone.max).trim()
    const layout = letter(text, zone, measure)!
    expect(layout.size).toBeGreaterThan(SMALLEST)
    expect(height(zone, layout.lines.length, layout.size)).toBeLessThanOrEqual(zone.h + 0.01)
    for (const { text: line, y } of layout.lines) {
      expect(measure(line, zone.look) * layout.size).toBeLessThanOrEqual(zone.w + 0.01)
      expect(y).toBeGreaterThan(zone.y)
      expect(y).toBeLessThanOrEqual(zone.y + zone.h + 1)
    }
  })

  it.each(zones)('%s : un cri sans espace ne déborde pas en largeur', (_, zone) => {
    const layout = letter('W'.repeat(zone.max), zone, widest)!
    for (const { text } of layout.lines) {
      expect(widest(text, zone.look) * layout.size).toBeLessThanOrEqual(zone.w + 0.01)
    }
  })

  it('garde la ponctuation avec son mot', () => {
    const zone = templateOf('chat').zones[0]!
    const { lines } = letter('Mais où étais-tu passé hier soir ?', zone, measure)!
    expect(lines.at(-1)!.text).toMatch(/\S\u00a0\?$/)
  })

  it('équilibre les lignes au lieu de laisser un mot orphelin', () => {
    const zone = templateOf('choc').zones[0]!
    const { lines } = letter('Quand tu ouvres le frigo pour la cinquième fois', zone, measure)!
    const lengths = lines.map(({ text }) => text.length)
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(12)
  })

  it('n’écrit rien pour une légende vide, sauf le texte d’office', () => {
    const { zones: bubble } = templateOf('incendie')
    expect(letter('   ', bubble[0]!, measure)).toBeNull()
    expect(captionOf([], bubble[1]!, 1)).toBe('Tout va bien.')
    expect(captionOf(['', ' Au secours '], bubble[1]!, 1)).toBe('Au secours')
  })
})

describe('modèles', () => {
  it('ont un identifiant unique et des zones dans l’image', () => {
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length)
    expect(all.length).toBeGreaterThanOrEqual(20)
    for (const { zones: list } of all) {
      expect(new Set(list.map(({ nom }) => nom)).size).toBe(list.length)
      for (const { x, y, w, h } of list) {
        expect(x).toBeGreaterThanOrEqual(0)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(x + w).toBeLessThanOrEqual(SIZE)
        expect(y + h).toBeLessThanOrEqual(SIZE)
      }
    }
  })

  it('trouvent toujours une idée à la bonne longueur', () => {
    for (const [, zone] of zones) {
      const fitting = data[`${zone.idee}s`].filter((text) => text.length <= zone.max)
      expect(fitting.length, zone.nom).toBeGreaterThanOrEqual(10)
    }
  })
})
