import { describe, expect, it } from 'vitest'
import { captionOf, letter, SMALLEST, STYLES, type Measure } from './lettering'
import { PHOTOS } from './photos'
import { SIZE, TEMPLATES, templateOf, type Template, type Zone } from './templates'

/** Largeurs moyennes mesurées dans le navigateur, par signe et à la taille 1. */
const measure: Measure = (text, look) => text.length * (look === 'choc' ? 0.45 : 0.56)
/** Pire cas : rien que des W. */
const widest: Measure = (text, look) => text.length * (look === 'choc' ? 0.72 : 0.95)

const all: readonly Template[] = TEMPLATES
const zones = all.flatMap(({ id, zones }) => zones.map((zone) => [`${id}, ${zone.nom}`, zone] as const))

const height = (zone: Zone, count: number, size: number) => count * STYLES[zone.look].line * size

describe('légendes : mise en page', () => {
  it('fait tenir la légende la plus longue dans chaque zone, sans descendre au plus petit', () => {
    const sentence = 'Quand tu réponds à tout le monde sauf à la seule personne concernée par le message'
    for (const [name, zone] of zones) {
      const layout = letter(sentence.slice(0, zone.max).trim(), zone, measure)!
      expect(layout.size, name).toBeGreaterThanOrEqual(SMALLEST)
      expect(height(zone, layout.lines.length, layout.size), name).toBeLessThanOrEqual(zone.h + 0.01)
      for (const { text: line, y } of layout.lines) {
        expect(measure(line, zone.look) * layout.size, name).toBeLessThanOrEqual(zone.w + 0.01)
        expect(y, name).toBeGreaterThan(zone.y)
        expect(y, name).toBeLessThanOrEqual(zone.y + zone.h + 1)
      }
    }
  })

  it('coupe un cri sans espace plutôt que de déborder en largeur', () => {
    for (const [name, zone] of zones) {
      const layout = letter('W'.repeat(zone.max), zone, widest)!
      for (const { text } of layout.lines) {
        expect(widest(text, zone.look) * layout.size, name).toBeLessThanOrEqual(zone.w + 0.01)
      }
    }
  })

  it('garde la ponctuation avec son mot', () => {
    const zone = templateOf('chat').zones[0]!
    const { lines } = letter('Mais où étais-tu passé hier soir ?', zone, measure)!
    expect(lines.at(-1)!.text).toMatch(/\S\u00a0\?$/)
  })

  it('équilibre les lignes au lieu de laisser un mot orphelin', () => {
    const zone = templateOf('pikachu').zones[0]!
    const { lines } = letter('Quand tu ouvres le frigo pour la cinquième fois', zone, measure)!
    const lengths = lines.map(({ text }) => text.length)
    expect(lengths.length).toBeGreaterThan(1)
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(12)
  })

  it('n’écrit que ce que le joueur a écrit', () => {
    const [zone] = templateOf('drake').zones
    expect(letter('   ', zone!, measure)).toBeNull()
    expect(captionOf([], 1)).toBe('')
    expect(captionOf(['', ' Au secours '], 0)).toBe('')
    expect(captionOf(['', ' Au secours '], 1)).toBe('Au secours')
  })
})

/** Taille réelle d'une photo, lue dans son en-tête. `null` : une variante rare, qu'on ne vérifie pas. */
function pixels(dataUrl: string): [number, number] | null {
  const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]!), (c) => c.charCodeAt(0))
  const big = (at: number) => bytes[at]! * 256 + bytes[at + 1]!
  if (dataUrl.startsWith('data:image/png')) return [big(18), big(22)]
  if (dataUrl.startsWith('data:image/webp')) {
    if (String.fromCharCode(...bytes.slice(12, 16)) !== 'VP8 ') return null
    return [big(26), big(28)].map((n) => ((n >> 8) | (n << 8)) & 0x3fff) as [number, number]
  }
  // JPEG : saute de bloc en bloc jusqu'à celui qui donne la taille.
  for (let at = 2; at < bytes.length; at += 2 + big(at + 2)) {
    if ([0xc0, 0xc1, 0xc2].includes(bytes[at + 1]!)) return [big(at + 7), big(at + 5)]
  }
  return null
}

describe('modèles', () => {
  it('ont un identifiant unique et des zones dans l’image', () => {
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length)
    expect(new Set(all.map(({ nom }) => nom)).size).toBe(all.length)
    expect(all.length).toBeGreaterThanOrEqual(80)
    for (const { id, w: width, h: height, zones: list } of all) {
      expect(Math.max(width, height), id).toBe(SIZE)
      expect(list.length, id).toBeGreaterThan(0)
      expect(new Set(list.map(({ nom }) => nom)).size, id).toBe(list.length)
      for (const { x, y, w, h, max } of list) {
        expect(Math.min(x, y), id).toBeGreaterThanOrEqual(0)
        expect(x + w, id).toBeLessThanOrEqual(width)
        expect(y + h, id).toBeLessThanOrEqual(height)
        expect(max, id).toBeGreaterThanOrEqual(15)
      }
    }
  })

  it('ne font jamais se chevaucher deux légendes', () => {
    for (const { id, zones: list } of all) {
      for (const [i, a] of list.entries()) {
        for (const b of list.slice(i + 1)) {
          const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y
          expect(apart, `${id} : ${a.nom} et ${b.nom}`).toBe(true)
        }
      }
    }
  })

  it('ont chacun leur photo, et chaque photo a son modèle', () => {
    expect(Object.keys(PHOTOS).sort()).toEqual(all.map(({ id }) => id).sort())
  })

  it('annoncent le vrai format de leur photo', async () => {
    const files = import.meta.glob<string>('./photos/*.{jpg,png,webp}', {
      query: '?inline',
      import: 'default',
    })
    for (const { id, w, h } of all) {
      const [, file] = Object.entries(files).find(([path]) => path.includes(`/${id}.`))!
      const size = pixels(await file())
      if (!size) continue
      expect(Math.abs(size[0] / size[1] - w / h), id).toBeLessThan(0.01)
      // En dessous, la photo serait floue.
      expect(Math.max(...size), id).toBeGreaterThanOrEqual(400)
    }
  })

  it('citent tous la source de leur photo', () => {
    const sources = import.meta.glob<string>('./photos/SOURCES.md', {
      eager: true,
      query: '?raw',
      import: 'default',
    })['./photos/SOURCES.md']!
    for (const { id } of all) expect(sources, id).toContain(`| \`${id}\` |`)
  })
})
