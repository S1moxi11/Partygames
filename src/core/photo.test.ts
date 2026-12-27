import { describe, expect, it } from 'vitest'
import { isMark, isPhoto, PHOTO_MAX, photoMark } from './photo'

const jpeg = `data:image/jpeg;base64,${'/9j/4AAQSkZJRg'.repeat(40)}==`

describe('selfies', () => {
  it('donne une empreinte stable, courte et propre à chaque image', () => {
    expect(photoMark(jpeg)).toBe(photoMark(jpeg))
    expect(photoMark(jpeg)).not.toBe(photoMark(`${jpeg.slice(0, -3)}A==`))
    expect(isMark(photoMark(jpeg))).toBe(true)
    expect(isMark(photoMark(''))).toBe(true)
  })

  it('n’accepte que de vraies images matricielles, et légères', () => {
    expect(isPhoto(jpeg)).toBe(true)
    expect(isPhoto('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false)
    expect(isPhoto('data:text/html;base64,PHN2Zz4=')).toBe(false)
    expect(isPhoto('https://exemple.fr/photo.jpg')).toBe(false)
    expect(isPhoto('data:image/jpeg;base64,")]url(')).toBe(false)
    expect(isPhoto(`data:image/jpeg;base64,${'A'.repeat(PHOTO_MAX)}`)).toBe(false)
    expect(isPhoto(null)).toBe(false)
  })

  it('refuse une empreinte farfelue', () => {
    for (const value of ['', 'abc', 'ABCDEFGH', '../../etc', 'a'.repeat(40), 12, null]) {
      expect(isMark(value)).toBe(false)
    }
  })
})
