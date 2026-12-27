import { describe, expect, it } from 'vitest'
import { fullHeight } from './fullHeight'

const iphone15 = { width: 393, screen: { width: 393, height: 852 }, top: 59 }

describe('hauteur de l’application installée sur iPhone', () => {
  it('rend les 59 px oubliés en bas d’un iPhone 15', () => {
    expect(fullHeight({ ...iphone15, height: 793 })).toBe(852)
  })

  it('garde la même hauteur quand iOS se corrige, pour ne pas osciller', () => {
    expect(fullHeight({ ...iphone15, height: 852 })).toBe(852)
  })

  it('corrige aussi un iPhone à bouton, sans barre d’accueil', () => {
    const se = { width: 375, screen: { width: 375, height: 667 }, top: 20 }
    expect(fullHeight({ ...se, height: 647 })).toBe(667)
  })

  it('reste prudent quand l’écart vient d’autre chose que la barre d’état', () => {
    // Clavier ouvert, puis page qui commence déjà sous la barre d'état.
    expect(fullHeight({ ...iphone15, height: 516 })).toBeNull()
    expect(fullHeight({ ...iphone15, height: 793, top: 0 })).toBeNull()
  })

  it('laisse faire le CSS en paysage, où il n’y a pas de barre d’état', () => {
    expect(
      fullHeight({ width: 852, height: 393, screen: iphone15.screen, top: 0 }),
    ).toBeNull()
  })
})
