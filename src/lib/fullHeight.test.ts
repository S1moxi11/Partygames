import { describe, expect, it } from 'vitest'
import { fullHeight } from './fullHeight'

const iphone15 = { width: 393, screen: { width: 393, height: 852 }, top: 59, bottom: 34 }

describe('hauteur de l’application installée sur iPhone', () => {
  it('rend les 59 px oubliés en bas d’un iPhone 15', () => {
    expect(fullHeight({ ...iphone15, height: 793 })).toBe(852)
  })

  it('ne corrige rien quand iOS annonce déjà tout l’écran', () => {
    expect(fullHeight({ ...iphone15, height: 852 })).toBeNull()
  })

  it('reste prudent quand l’écart vient d’autre chose que la barre d’état', () => {
    // Clavier, partage d'écran sur iPad, ou page qui s'arrête vraiment plus haut.
    expect(fullHeight({ ...iphone15, height: 516 })).toBeNull()
    expect(fullHeight({ ...iphone15, height: 793, bottom: 0 })).toBeNull()
    expect(fullHeight({ ...iphone15, height: 793, top: 0 })).toBeNull()
  })

  it('compare au petit côté de l’écran en paysage', () => {
    const paysage = { width: 852, screen: iphone15.screen, top: 0, bottom: 21 }
    expect(fullHeight({ ...paysage, height: 393 })).toBeNull()
  })
})
