import { describe, expect, it } from 'vitest'
import { wrap } from './wrap'

/** Police imaginaire : chaque caractère a une largeur de 1. */
const width = (text: string) => Array.from(text).length

describe('découpage en lignes', () => {
  it('ne dépasse jamais la largeur et ne perd aucun mot', () => {
    const text = 'Un pingouin négocie son crédit immobilier avec une banquière très patiente'
    const lines = wrap(text, 18, width)
    expect(lines.every((line) => width(line) <= 18)).toBe(true)
    expect(lines.join(' ')).toBe(text)
  })

  it('coupe un mot interminable', () => {
    expect(wrap('Aaaaaaaaaah', 4, width)).toEqual(['Aaaa', 'aaaa', 'aah'])
  })

  it('termine par des points de suspension quand la place manque', () => {
    const lines = wrap('un deux trois quatre cinq six', 8, width, { max: 2 })
    expect(lines).toEqual(['un deux', 'trois…'])
  })

  it('garde la ponctuation double avec son mot', () => {
    expect(wrap('Tu viens ?', 8, width)).toEqual(['Tu', 'viens\u00a0?'])
  })

  it('équilibre un titre sur le même nombre de lignes', () => {
    const lines = wrap('Léa et Tom lisent dans les pensées', 28, width, { balanced: true })
    expect(lines).toEqual(['Léa et Tom lisent', 'dans les pensées'])
  })

  it('ne rend rien pour un texte vide', () => {
    expect(wrap('   ', 10, width)).toEqual([])
  })
})
