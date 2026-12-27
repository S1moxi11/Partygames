/**
 * Les modèles, sans leurs dessins : où l'on écrit, et combien. Ce fichier ne
 * dépend pas de React, le moteur de jeu peut donc s'en servir.
 */

/** Côté de l'image, dans ses propres unités. */
export const SIZE = 400

export interface Zone {
  /** Ce qu'on écrit là, pour guider la saisie. */
  nom: string
  x: number
  y: number
  w: number
  h: number
  /** Taille de départ du texte : il rétrécit pour tenir. */
  size: number
  /** Nombre de signes acceptés. */
  max: number
  /** `choc` : capitales blanches cernées de noir. `encre` : sur papier. `craie` : sur fond sombre. */
  look: 'choc' | 'encre' | 'craie'
  align?: 'haut' | 'bas'
  /** Inclinaison, en degrés. */
  tilt?: number
  /** Nature du texte attendu, pour proposer une idée qui convient. */
  idee: 'situation' | 'etiquette' | 'replique'
  /** Texte présent d'office, que l'on peut remplacer. */
  defaut?: string
}

export interface Template {
  id: string
  nom: string
  /** Mode d'emploi, en une phrase. */
  aide: string
  zones: readonly Zone[]
}

const haut = (nom: string, patch: Partial<Zone> = {}): Zone => ({
  nom,
  x: 12,
  y: 8,
  w: 376,
  h: 86,
  size: 42,
  max: 70,
  look: 'choc',
  align: 'haut',
  idee: 'situation',
  ...patch,
})

const bas = (nom: string, patch: Partial<Zone> = {}): Zone => ({
  nom,
  x: 12,
  y: 318,
  w: 376,
  h: 74,
  size: 42,
  max: 60,
  look: 'choc',
  align: 'bas',
  idee: 'situation',
  ...patch,
})

/** Bandes empilées, texte à côté du dessin. */
const bandes = (noms: readonly string[], patch: Partial<Zone>): Zone[] =>
  noms.map((nom, i) => {
    const h = SIZE / noms.length
    return {
      nom,
      x: 10,
      y: Math.round(i * h) + 8,
      w: 216,
      h: Math.round(h) - 16,
      size: 30,
      max: 60,
      look: 'encre',
      idee: 'etiquette',
      ...patch,
    }
  })

const etiquette = (nom: string, x: number, y: number, w: number, h: number, patch: Partial<Zone> = {}): Zone => ({
  nom,
  x,
  y,
  w,
  h,
  size: 28,
  max: 32,
  look: 'choc',
  idee: 'etiquette',
  ...patch,
})

export const TEMPLATES = [
  {
    id: 'boutons',
    nom: 'Le dilemme',
    aide: 'Deux envies, une seule bonne décision.',
    zones: [
      etiquette('Bouton de gauche', 24, 18, 152, 72, { look: 'encre', max: 40, tilt: -2.5 }),
      etiquette('Bouton de droite', 224, 18, 152, 72, { look: 'encre', max: 40, tilt: 2.5 }),
      bas('Qui hésite ?', { y: 340, h: 52, size: 36, max: 40, idee: 'etiquette' }),
    ],
  },
  {
    id: 'refus',
    nom: 'Non merci, oui merci',
    aide: 'Ce que tu refuses, puis ce que tu acceptes sans honte.',
    zones: [
      etiquette('Non merci', 192, 12, 196, 176, { look: 'encre', size: 34, max: 60 }),
      etiquette('Oui merci', 192, 212, 196, 176, { look: 'encre', size: 34, max: 60 }),
    ],
  },
  {
    id: 'distrait',
    nom: 'La tentation',
    aide: 'Ce qui te fait envie, toi, et ce que tu délaisses.',
    zones: [
      etiquette('La tentation', 4, 306, 134, 86),
      etiquette('Toi', 142, 306, 128, 86),
      etiquette('Ce que tu délaisses', 274, 306, 122, 86),
    ],
  },
  {
    id: 'avis',
    nom: 'Fais-moi changer d’avis',
    aide: 'Une opinion indéfendable, défendue avec aplomb.',
    zones: [
      etiquette('Ton opinion', 56, 250, 288, 86, {
        look: 'encre',
        size: 34,
        max: 70,
        idee: 'situation',
      }),
      etiquette('La provocation', 56, 342, 288, 34, {
        look: 'encre',
        size: 24,
        max: 36,
        idee: 'replique',
        defaut: 'Fais-moi changer d’avis.',
      }),
    ],
  },
  {
    id: 'incendie',
    nom: 'Tout va bien',
    aide: 'Tout s’écroule, et pourtant.',
    zones: [
      haut('La catastrophe', { h: 82, size: 38 }),
      etiquette('Ce que tu te dis', 250, 124, 122, 68, {
        look: 'encre',
        defaut: 'Tout va bien.',
        idee: 'replique',
      }),
    ],
  },
  {
    id: 'cerveau',
    nom: 'L’illumination',
    aide: 'Quatre solutions, de la plus banale à la plus géniale.',
    zones: bandes(['Idée normale', 'Bonne idée', 'Idée brillante', 'Illumination'], { w: 226 }),
  },
  {
    id: 'chat',
    nom: 'La dispute',
    aide: 'Un reproche, et une réponse d’une dignité absolue.',
    zones: [
      etiquette('Le reproche', 8, 8, 184, 106, { max: 60, align: 'haut', idee: 'situation' }),
      etiquette('La réponse du chat', 208, 8, 184, 124, { max: 60, align: 'haut', idee: 'replique' }),
    ],
  },
  {
    id: 'choc',
    nom: 'Le choc',
    aide: 'La seconde exacte où tu comprends.',
    zones: [haut('La situation', { h: 90 }), bas('La révélation', { idee: 'replique' })],
  },
  {
    id: 'sortie',
    nom: 'La sortie',
    aide: 'La route raisonnable, et celle que tu prends.',
    zones: [
      etiquette('Tout droit', 26, 22, 154, 68, { look: 'craie' }),
      etiquette('La sortie', 220, 22, 154, 68, { look: 'craie' }),
      etiquette('Qui conduit ?', 140, 340, 250, 52, { size: 32 }),
    ],
  },
  {
    id: 'astronautes',
    nom: 'Depuis toujours',
    aide: 'Une découverte, et quelqu’un qui savait déjà.',
    zones: [
      etiquette('La découverte', 12, 12, 262, 104, { size: 34, max: 60, idee: 'situation' }),
      etiquette('La réponse', 200, 132, 190, 52, {
        max: 36,
        defaut: 'Depuis toujours.',
        idee: 'replique',
      }),
    ],
  },
  {
    id: 'poignee',
    nom: 'Le point commun',
    aide: 'Deux mondes que tout oppose, un seul terrain d’entente.',
    zones: [
      haut('Le point commun', { h: 76, size: 38, max: 50, idee: 'etiquette' }),
      etiquette('Bras de gauche', 6, 300, 176, 88),
      etiquette('Bras de droite', 218, 300, 176, 88),
    ],
  },
  {
    id: 'velo',
    nom: 'Le bâton dans la roue',
    aide: 'Tout allait bien, jusqu’à ce que tu t’en mêles.',
    zones: bandes(['Tout va bien', 'Le sabotage', 'La mauvaise foi'], {
      x: 200,
      w: 190,
      size: 28,
      idee: 'situation',
    }),
  },
  {
    id: 'pioche',
    nom: 'Pioche vingt-cinq',
    aide: 'Un ordre tout simple, et quelqu’un qui préfère piocher.',
    zones: [
      etiquette('L’ordre', 30, 44, 132, 124, { look: 'craie', max: 60, tilt: -4 }),
      etiquette('La menace', 37, 176, 132, 64, {
        look: 'craie',
        size: 24,
        tilt: -4,
        max: 40,
        defaut: 'ou pioche vingt-cinq cartes',
      }),
      etiquette('Qui pioche ?', 206, 340, 188, 54, { size: 30 }),
    ],
  },
  {
    id: 'squelette',
    nom: 'Toujours là',
    aide: 'Une attente beaucoup, beaucoup trop longue.',
    zones: [haut('Ce que tu attends', { h: 74 }), bas('Depuis quand ?', { y: 336, h: 56, size: 36, idee: 'replique' })],
  },
  {
    id: 'panique',
    nom: 'Panique, calme, panique',
    aide: 'Une bonne nouvelle, coincée entre deux mauvaises.',
    zones: bandes(['Panique', 'Calme', 'Panique totale'], { idee: 'situation' }),
  },
  {
    id: 'malin',
    nom: 'Pas bête',
    aide: 'Un raisonnement imparable, à condition de ne pas réfléchir.',
    zones: [haut('Si tu…', { h: 90 }), bas('Alors…', { idee: 'replique' })],
  },
  {
    id: 'singe',
    nom: 'Regard fuyant',
    aide: 'Le moment où tu fais semblant de rien.',
    zones: [haut('La situation', { h: 108, max: 80 }), bas('Toi, après', { y: 334, h: 58, size: 38, idee: 'replique' })],
  },
  {
    id: 'affaires',
    nom: 'Les affaires marchent',
    aide: 'Une décision financière dont tu es bien trop fier.',
    zones: [
      haut('La bonne affaire', { h: 92 }),
      etiquette('Le verdict', 206, 322, 186, 66, { size: 40, max: 24, defaut: 'Rentable' }),
    ],
  },
  {
    id: 'costaud',
    nom: 'Avant, maintenant',
    aide: 'La grande époque, et ce qu’il en reste.',
    zones: [
      etiquette('Titre de gauche', 8, 8, 216, 50, { max: 30, defaut: 'Avant' }),
      etiquette('Titre de droite', 232, 150, 160, 56, { max: 30, defaut: 'Maintenant' }),
      etiquette('La grande époque', 6, 320, 224, 74, { size: 26, max: 50, idee: 'situation' }),
      etiquette('Aujourd’hui', 236, 322, 160, 72, { size: 26, max: 50, idee: 'situation' }),
    ],
  },
  {
    id: 'miroir',
    nom: 'Moi, à moi-même',
    aide: 'La raison, puis la petite voix qui gagne toujours.',
    zones: [
      etiquette('Toi', 6, 286, 188, 108, { max: 60, align: 'bas', idee: 'situation' }),
      etiquette('Ta petite voix', 206, 286, 188, 108, { max: 60, align: 'bas', idee: 'replique' }),
    ],
  },
  {
    id: 'papillon',
    nom: 'Est-ce un pigeon ?',
    aide: 'Quelqu’un se trompe, avec beaucoup de sincérité.',
    zones: [
      etiquette('Qui se trompe ?', 20, 278, 196, 48),
      etiquette('Le papillon', 214, 10, 178, 48),
      bas('La question', { y: 338, h: 54, size: 36, max: 50, idee: 'replique', defaut: 'C’est un pigeon ?' }),
    ],
  },
  {
    id: 'philo',
    nom: 'Le grand penseur',
    aide: 'Une question vertigineuse, posée beaucoup trop tard.',
    zones: [haut('Si…', { h: 82 }), bas('Alors pourquoi… ?', { idee: 'replique' })],
  },
  {
    id: 'chic',
    nom: 'Version chic',
    aide: 'La même chose, dite avec plus de tenue.',
    zones: [
      etiquette('Version normale', 192, 12, 196, 176, { look: 'encre', size: 34, max: 60 }),
      etiquette('Version chic', 192, 212, 196, 176, { look: 'encre', size: 34, max: 70 }),
    ],
  },
  {
    id: 'tombe',
    nom: 'Ci-gît',
    aide: 'Rends un dernier hommage à ce que tu as perdu.',
    zones: [
      etiquette('L’inscription', 126, 118, 148, 32, {
        look: 'encre',
        max: 20,
        defaut: 'Ci-gît',
      }),
      etiquette('Le défunt', 104, 156, 186, 146, { look: 'encre', size: 36, max: 60 }),
    ],
  },
] as const satisfies readonly Template[]

export type TemplateId = (typeof TEMPLATES)[number]['id']

export function templateOf(id: string): Template {
  return TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0]
}
