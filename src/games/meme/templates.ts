/**
 * Les modèles : de vrais mèmes connus, et l'endroit où chacun écrit. Ce fichier
 * ne dépend ni de React ni des photos, le moteur de jeu peut donc s'en servir.
 *
 * Pour en ajouter un : déposer sa photo dans `photos/`, sous son identifiant,
 * noter d'où elle vient dans `photos/SOURCES.md`, puis l'ajouter à la liste.
 */

/** Grand côté de chaque photo, dans les unités des zones. */
export const SIZE = 400

export interface Zone {
  /** Ce qu'on écrit là, pour guider la saisie. Jamais affiché sur la photo. */
  nom: string
  x: number
  y: number
  w: number
  h: number
  /** Taille de départ du texte : il rétrécit pour tenir. */
  size: number
  /** Nombre de signes acceptés. */
  max: number
  /** `choc` : capitales blanches cernées de noir. `encre` : sur fond clair. `craie` : sur fond sombre. */
  look: 'choc' | 'encre' | 'craie'
  align?: 'haut' | 'bas'
  /** Inclinaison, en degrés. */
  tilt?: number
}

export interface Template {
  /** Aussi le nom du fichier, dans `photos/`. */
  id: string
  /** Le nom sous lequel on trouve ce mème partout. */
  nom: string
  /** Mode d'emploi, en une phrase. */
  aide: string
  /** Format de la photo : son grand côté vaut toujours `SIZE`. */
  w: number
  h: number
  zones: readonly Zone[]
}

type Patch = Partial<Pick<Zone, 'size' | 'max' | 'align' | 'tilt'>>
type Draw = (nom: string, x: number, y: number, w: number, h: number, patch?: Patch) => Zone

/** Surface que prend un signe encore agréable à lire : elle fixe la longueur des légendes. */
const SIGN = { choc: 175, encre: 205, craie: 205 }

const zone =
  (look: Zone['look']): Draw =>
  (nom, x, y, w, h, patch) => ({
    nom,
    x,
    y,
    w,
    h,
    look,
    size: 40,
    max: Math.min(80, Math.max(15, Math.round((w * h) / SIGN[look] / 5) * 5)),
    ...patch,
  })

const choc = zone('choc')
const encre = zone('encre')
const craie = zone('craie')

/** Les deux bandes classiques, sur toute la largeur de la photo. */
const haut = (w: number, h: number, nom = 'En haut'): Zone =>
  choc(nom, 8, 8, w - 16, h - 3, { align: 'haut' })
const bas = (w: number, bottom: number, h: number, nom = 'En bas'): Zone =>
  choc(nom, 8, bottom - h - 5, w - 16, h, { align: 'bas' })

export const TEMPLATES: readonly [Template, ...Template[]] = [
  // Des cases à remplir.
  {
    id: 'drake',
    nom: 'Drake Hotline Bling',
    aide: 'Ce que tu refuses, puis ce que tu préfères.',
    w: 400,
    h: 400,
    zones: [encre('Non merci', 208, 8, 184, 184), encre('Oui, ça', 208, 208, 184, 184)],
  },
  {
    id: 'winnie',
    nom: 'Tuxedo Winnie the Pooh',
    aide: 'La version simple, puis la version chic.',
    w: 400,
    h: 291,
    zones: [encre('Version simple', 180, 6, 212, 134), encre('Version chic', 180, 154, 212, 130)],
  },
  {
    id: 'cerveau',
    nom: 'Expanding Brain',
    aide: 'De l’idée banale à l’illumination.',
    w: 285,
    h: 400,
    zones: [
      encre('Idée banale', 6, 6, 128, 86),
      encre('Bonne idée', 6, 106, 128, 90),
      encre('Idée brillante', 6, 207, 128, 80),
      encre('Illumination', 6, 303, 128, 90),
    ],
  },
  {
    id: 'clown',
    nom: 'Clown Applying Makeup',
    aide: 'Quatre étapes pour se ridiculiser.',
    w: 376,
    h: 400,
    zones: [
      encre('Étape 1', 8, 8, 216, 84),
      encre('Étape 2', 8, 108, 216, 84),
      encre('Étape 3', 8, 208, 194, 84),
      encre('Étape 4', 8, 308, 216, 84),
    ],
  },
  {
    id: 'panique',
    nom: 'Panik Kalm Panik',
    aide: 'Panique, soulagement, panique.',
    w: 291,
    h: 400,
    zones: [
      encre('Panique', 10, 8, 122, 118),
      encre('Soulagement', 10, 144, 122, 118),
      encre('Encore pire', 10, 279, 122, 114),
    ],
  },
  {
    id: 'gru',
    nom: 'Gru’s Plan',
    aide: 'Un plan parfait, jusqu’à la dernière feuille.',
    w: 400,
    h: 257,
    zones: [
      encre('Étape 1', 115, 32, 74, 90),
      encre('Étape 2', 317, 34, 74, 88),
      encre('Le problème', 118, 162, 72, 90),
      encre('Le problème, relu', 318, 162, 72, 90),
    ],
  },
  {
    id: 'boutons',
    nom: 'Two Buttons',
    aide: 'Un choix impossible.',
    w: 264,
    h: 400,
    zones: [
      encre('Bouton gauche', 24, 42, 86, 42, { tilt: -11 }),
      encre('Bouton droit', 118, 27, 68, 36, { tilt: -8 }),
      bas(264, 384, 54, 'Qui hésite'),
    ],
  },
  {
    id: 'pareil',
    nom: 'They’re the Same Picture',
    aide: 'Deux choses que quelqu’un trouve identiques.',
    w: 358,
    h: 400,
    zones: [
      encre('Feuille de gauche', 44, 42, 108, 70, { tilt: 6 }),
      encre('Feuille de droite', 214, 64, 114, 74, { tilt: 8 }),
      choc('Qui ne voit rien', 118, 322, 234, 50, { align: 'bas' }),
    ],
  },
  {
    id: 'avis',
    nom: 'Change My Mind',
    aide: 'Un avis que personne ne te fera changer.',
    w: 400,
    h: 300,
    zones: [encre('La pancarte', 178, 184, 164, 60, { tilt: -6 })],
  },
  {
    id: 'uno',
    nom: 'UNO Draw 25 Cards',
    aide: 'Ce que quelqu’un refuse de faire, quitte à tout piocher.',
    w: 400,
    h: 395,
    zones: [
      encre('Sur la carte', 74, 106, 106, 92),
      choc('Qui préfère piocher', 208, 5, 186, 40, { align: 'haut' }),
    ],
  },
  {
    id: 'jours',
    nom: '0 Days Without',
    aide: 'Le compteur retombe à zéro : « 0 jour sans… ».',
    w: 400,
    h: 260,
    zones: [encre('Zéro jour sans', 216, 72, 178, 64)],
  },
  {
    id: 'nuls',
    nom: 'Pour les Nuls',
    aide: 'Le guide idéal pour bien débuter.',
    w: 285,
    h: 400,
    zones: [
      craie('Le titre', 10, 50, 266, 84),
      encre('Premier argument', 170, 278, 110, 29),
      encre('Deuxième argument', 170, 308, 110, 29),
      encre('Troisième argument', 170, 344, 110, 29),
    ],
  },
  {
    id: 'batman',
    nom: 'Batman Slapping Robin',
    aide: 'Une phrase coupée net.',
    w: 400,
    h: 400,
    zones: [encre('Robin', 6, 5, 176, 74), encre('Batman', 212, 6, 182, 76)],
  },
  {
    id: 'chat',
    nom: 'Woman Yelling at a Cat',
    aide: 'Une accusation, et la réponse du chat.',
    w: 400,
    h: 258,
    zones: [encre('Elle crie', 6, 3, 190, 52), encre('Le chat répond', 206, 3, 188, 52)],
  },
  {
    id: 'singe',
    nom: 'Monkey Puppet',
    aide: 'Quand tu regardes ailleurs, l’air de rien.',
    w: 400,
    h: 333,
    zones: [encre('La situation', 10, 6, 380, 108)],
  },
  {
    id: 'pikachu',
    nom: 'Surprised Pikachu',
    aide: 'Une énorme surprise, pourtant évidente.',
    w: 400,
    h: 400,
    zones: [encre('La situation', 12, 8, 376, 142)],
  },
  {
    id: 'depart',
    nom: 'Ight Imma Head Out',
    aide: 'Le moment précis où tu décides de partir.',
    w: 342,
    h: 400,
    zones: [encre('La situation', 10, 6, 322, 86)],
  },
  {
    id: 'battre',
    nom: 'OSS 117, J’aime me battre',
    aide: 'Ce qui te donne envie d’en découdre.',
    w: 400,
    h: 348,
    zones: [encre('La situation', 10, 5, 380, 70)],
  },
  {
    id: 'fete',
    nom: 'They Don’t Know',
    aide: 'Ce que personne ne sait à cette soirée.',
    w: 399,
    h: 400,
    zones: [encre('Ce qu’il se dit', 130, 6, 262, 76)],
  },
  {
    id: 'cheems',
    nom: 'Buff Doge vs. Cheems',
    aide: 'Avant, c’était quelque chose. Maintenant…',
    w: 400,
    h: 307,
    zones: [
      encre('Titre du costaud', 8, 3, 184, 32),
      encre('Le costaud', 8, 228, 184, 74),
      encre('Titre de Cheems', 208, 3, 184, 32),
      encre('Cheems', 208, 232, 184, 70),
    ],
  },
  {
    id: 'kombucha',
    nom: 'Kombucha Girl',
    aide: 'Non… Enfin, à la réflexion…',
    w: 400,
    h: 342,
    zones: [encre('D’abord', 8, 8, 186, 104), encre('Finalement', 208, 8, 186, 94)],
  },

  // Des étiquettes à coller sur chacun.
  {
    id: 'distrait',
    nom: 'Distracted Boyfriend',
    aide: 'Une tentation, et ce qu’on oublie pour elle.',
    w: 400,
    h: 267,
    zones: [
      choc('La tentation', 46, 178, 140, 62),
      choc('Le garçon', 190, 118, 104, 62),
      choc('Sa copine', 296, 172, 100, 60),
    ],
  },
  {
    id: 'sortie',
    nom: 'Left Exit 12 Off Ramp',
    aide: 'La route toute tracée, et la sortie de dernière minute.',
    w: 400,
    h: 382,
    zones: [
      choc('Tout droit', 95, 48, 62, 80),
      choc('La sortie', 206, 48, 86, 80),
      choc('La voiture', 104, 312, 192, 52),
    ],
  },
  {
    id: 'poignee',
    nom: 'Epic Handshake',
    aide: 'Deux camps que tout oppose, sauf une chose.',
    w: 400,
    h: 287,
    zones: [
      choc('Premier camp', 6, 126, 116, 70),
      choc('Deuxième camp', 274, 126, 120, 70),
      choc('Ce qui les unit', 192, 8, 150, 74),
    ],
  },
  {
    id: 'ballon',
    nom: 'Running Away Balloon',
    aide: 'Une envie qui s’envole, et ce qui la retient.',
    w: 297,
    h: 400,
    zones: [
      choc('Le personnage', 4, 138, 116, 50),
      encre('Le ballon', 184, 44, 108, 76),
      encre('Ce qui le retient', 3, 300, 86, 80),
    ],
  },
  {
    id: 'astronautes',
    nom: 'Always Has Been',
    aide: 'Une vérité cachée depuis toujours.',
    w: 400,
    h: 225,
    zones: [
      choc('La planète', 44, 76, 128, 62),
      choc('La découverte', 176, 6, 122, 84),
      choc('La réponse', 228, 160, 166, 58),
    ],
  },
  {
    id: 'offre',
    nom: 'Trade Offer',
    aide: 'Un échange pas franchement équitable.',
    w: 306,
    h: 400,
    zones: [
      choc('Ce que je reçois', 6, 92, 138, 58, { align: 'haut' }),
      choc('Ce que tu reçois', 160, 92, 140, 58, { align: 'haut' }),
      bas(306, 400, 56, 'Qui propose'),
    ],
  },
  {
    id: 'pigeon',
    nom: 'Is This a Pigeon?',
    aide: 'Quelqu’un qui confond tout.',
    w: 400,
    h: 359,
    zones: [
      choc('Le garçon', 8, 236, 152, 52),
      choc('Le papillon', 262, 124, 134, 58),
      bas(400, 359, 50, 'Sa question'),
    ],
  },
  {
    id: 'velo',
    nom: 'Bike Fall',
    aide: 'Se mettre un bâton dans les roues, puis se plaindre.',
    w: 294,
    h: 400,
    zones: [
      encre('Avant', 156, 22, 114, 82),
      encre('Le bâton dans les roues', 24, 184, 104, 80),
      encre('La faute à qui ?', 146, 280, 124, 42),
    ],
  },
  {
    id: 'spiderman',
    nom: 'Spider-Man Pointing at Spider-Man',
    aide: 'Trois personnes qui s’accusent de la même chose.',
    w: 400,
    h: 367,
    zones: [
      choc('À gauche', 6, 202, 132, 58),
      choc('Au milieu', 142, 4, 146, 38),
      choc('À droite', 262, 202, 134, 58),
    ],
  },
  {
    id: 'bus',
    nom: 'Two Guys on a Bus',
    aide: 'La même situation, vue par deux personnes.',
    w: 400,
    h: 354,
    zones: [
      choc('Côté ombre', 4, 126, 134, 60),
      choc('Côté soleil', 264, 102, 132, 62),
      choc('Le trajet', 104, 14, 176, 70),
    ],
  },
  {
    id: 'dragons',
    nom: 'Three-Headed Dragon',
    aide: 'Deux têtes très sérieuses, et la troisième…',
    w: 400,
    h: 320,
    zones: [
      choc('Tête de gauche', 4, 208, 130, 62),
      choc('Tête du milieu', 137, 208, 126, 62),
      choc('Tête de droite', 266, 208, 130, 62),
    ],
  },
  {
    id: 'chemins',
    nom: 'Two Paths',
    aide: 'Deux chemins, un choix.',
    w: 400,
    h: 400,
    zones: [
      choc('Le chemin lumineux', 4, 200, 122, 74),
      choc('Le chemin sombre', 274, 200, 122, 74),
      choc('Qui choisit', 128, 250, 144, 44),
    ],
  },
  {
    id: 'bouton-bleu',
    nom: 'Blank Nut Button',
    aide: 'Le bouton auquel on ne résiste pas.',
    w: 400,
    h: 297,
    zones: [choc('Le bouton', 26, 158, 160, 64), choc('La main', 196, 116, 166, 72)],
  },
  {
    id: 'scooby',
    nom: 'Scooby-Doo Mask Reveal',
    aide: 'Mais qui se cachait derrière tout ça ?',
    w: 300,
    h: 400,
    zones: [
      choc('Le fantôme', 4, 136, 112, 58),
      choc('Qui démasque', 192, 142, 104, 54),
      choc('Sous le masque', 4, 332, 122, 60),
    ],
  },
  {
    id: 'scotch',
    nom: 'Flex Tape',
    aide: 'Un gros problème, une solution bricolée.',
    w: 357,
    h: 400,
    zones: [
      choc('Qui répare', 56, 80, 116, 46),
      choc('Le problème', 214, 100, 138, 62),
      choc('La solution', 112, 262, 180, 48),
    ],
  },
  {
    id: 'brillant',
    nom: 'This Is Brilliant, But I Like This',
    aide: 'Ce qui est parfait, et ce que tu préfères quand même.',
    w: 387,
    h: 400,
    zones: [
      choc('Ce qui est parfait', 192, 88, 136, 58),
      choc('Ce que tu préfères', 20, 284, 146, 58),
    ],
  },
  {
    id: 'carlo',
    nom: 'Squidward Window',
    aide: 'Regarder les autres s’amuser sans toi.',
    w: 400,
    h: 281,
    zones: [choc('Qui regarde', 6, 8, 148, 66), choc('Dehors', 182, 152, 206, 62)],
  },
  {
    id: 'feu',
    nom: 'This Is Fine',
    aide: 'Tout brûle, mais tout va bien.',
    w: 400,
    h: 194,
    zones: [
      choc('La situation', 12, 10, 180, 50, { align: 'haut' }),
      choc('Le chien', 206, 134, 188, 52, { align: 'bas' }),
    ],
  },
  {
    id: 'lanta',
    nom: 'Koh-Lanta, seul à l’écart',
    aide: 'Le groupe d’un côté, quelqu’un de l’autre.',
    w: 400,
    h: 225,
    zones: [choc('Le groupe', 40, 8, 178, 52), choc('À l’écart', 262, 40, 134, 60)],
  },
  {
    id: 'zidane',
    nom: 'Coup de boule de Zidane',
    aide: 'Un désaccord vite réglé.',
    w: 400,
    h: 240,
    zones: [
      choc('Qui frappe', 4, 5, 112, 46),
      choc('Qui recule', 288, 5, 108, 50),
      bas(400, 240, 40, 'La légende'),
    ],
  },
  {
    id: 'tombe',
    nom: 'Grant Gustin Over Grave',
    aide: 'Survivre à quelque chose, et en être très fier.',
    w: 400,
    h: 380,
    zones: [encre('Sur la tombe', 57, 122, 100, 86), choc('Qui pose', 214, 268, 172, 58)],
  },

  // Un dialogue, ou un avant et un après.
  {
    id: 'anakin',
    nom: 'Anakin and Padmé',
    aide: 'Une bonne nouvelle… Enfin, presque.',
    w: 400,
    h: 400,
    zones: [
      choc('Anakin annonce', 6, 140, 188, 54, { align: 'bas' }),
      choc('Padmé se rassure', 206, 150, 188, 44, { align: 'bas' }),
      choc('Padmé comprend', 206, 352, 188, 42, { align: 'bas' }),
    ],
  },
  {
    id: 'kermit',
    nom: 'Evil Kermit',
    aide: 'Toi, et la petite voix qui te pousse à la bêtise.',
    w: 400,
    h: 186,
    zones: [haut(400, 44, 'Toi'), bas(400, 186, 44, 'La petite voix')],
  },
  {
    id: 'couple',
    nom: 'I Bet He’s Thinking About Other Women',
    aide: 'Ce qu’elle imagine, et ce qu’il pense vraiment.',
    w: 400,
    h: 225,
    zones: [
      choc('Elle se dit', 5, 156, 190, 64, { align: 'bas' }),
      choc('Il se dit', 205, 156, 190, 64, { align: 'bas' }),
    ],
  },
  {
    id: 'harold',
    nom: 'Hide the Pain Harold',
    aide: 'Sourire pour cacher la douleur.',
    w: 319,
    h: 400,
    zones: [bas(319, 200, 50, 'Première image'), bas(319, 400, 50, 'Deuxième image')],
  },
  {
    id: 'pedro',
    nom: 'Nicolas Cage and Pedro Pascal',
    aide: 'L’un souffre, l’autre rayonne.',
    w: 254,
    h: 400,
    zones: [bas(254, 202, 52, 'Qui souffre'), bas(254, 398, 52, 'Qui rayonne')],
  },
  {
    id: 'solitude',
    nom: 'Sad Pablo Escobar',
    aide: 'Un grand moment de solitude.',
    w: 400,
    h: 394,
    zones: [
      bas(400, 194, 54, 'Première image'),
      choc('Deuxième image', 5, 338, 188, 52, { align: 'bas' }),
      choc('Troisième image', 207, 204, 188, 56, { align: 'haut' }),
    ],
  },
  {
    id: 'homer',
    nom: 'Homer Backs Into the Bushes',
    aide: 'L’art de disparaître discrètement.',
    w: 400,
    h: 400,
    zones: [
      choc('Homer est là', 12, 138, 180, 54, { align: 'bas' }),
      choc('Homer n’est plus là', 208, 292, 180, 58),
    ],
  },
  {
    id: 'frissons',
    nom: 'Whisper and Goosebumps',
    aide: 'La phrase qui donne des frissons.',
    w: 400,
    h: 400,
    zones: [
      choc('Le murmure', 214, 128, 180, 82, { align: 'bas' }),
      bas(400, 400, 80, 'Les frissons'),
    ],
  },
  {
    id: 'pau',
    nom: 'Le Train pour Pau',
    aide: 'Un dialogue de sourds au guichet.',
    w: 400,
    h: 225,
    zones: [
      choc('Au guichet', 5, 160, 190, 60, { align: 'bas' }),
      choc('Le client', 205, 160, 190, 60, { align: 'bas' }),
    ],
  },
  {
    id: 'fouras',
    nom: 'Père Fouras',
    aide: 'Une énigme, et sa réponse.',
    w: 400,
    h: 289,
    zones: [
      choc('Son énigme', 6, 6, 236, 78, { align: 'haut' }),
      bas(400, 289, 52, 'La réponse'),
    ],
  },
  {
    id: 'gus',
    nom: 'We Are Not the Same',
    aide: 'Toi, moi, et toute la différence.',
    w: 280,
    h: 400,
    zones: [bas(280, 328, 66, 'Toi'), bas(280, 400, 64, 'Moi')],
  },

  // Une place libre à côté du personnage.
  {
    id: 'ah',
    nom: 'AH ! Denis Brogniart',
    aide: 'Une surprise totale.',
    w: 400,
    h: 225,
    zones: [choc('La situation', 8, 10, 196, 132), bas(400, 225, 46, 'La réaction')],
  },
  {
    id: 'pouce',
    nom: 'Thumbs Up Crying Cat',
    aide: 'Dire que ça va quand ça ne va pas.',
    w: 400,
    h: 225,
    zones: [choc('La situation', 8, 8, 240, 104), choc('La réaction', 8, 124, 152, 94)],
  },
  {
    id: 'stonks',
    nom: 'Stonks',
    aide: 'Une excellente affaire, ou pas.',
    w: 400,
    h: 281,
    zones: [
      choc('L’affaire', 134, 5, 260, 66, { align: 'haut' }),
      choc('Le bilan', 160, 212, 234, 64, { align: 'bas' }),
    ],
  },
  {
    id: 'travolta',
    nom: 'Confused Travolta',
    aide: 'Quand tu cherches et que tu ne trouves pas.',
    w: 400,
    h: 225,
    zones: [choc('La situation', 228, 6, 166, 100), bas(400, 225, 52, 'La réaction')],
  },
  {
    id: 'calme',
    nom: 'C’est trop calme, Numérobis',
    aide: 'Quelque chose ne tourne pas rond.',
    w: 400,
    h: 225,
    zones: [choc('La situation', 206, 8, 188, 116), bas(400, 225, 48, 'La réaction')],
  },
  {
    id: 'jamel',
    nom: 'Jamel gêné',
    aide: 'Un malaise en direct.',
    w: 400,
    h: 257,
    zones: [choc('La situation', 244, 8, 150, 140), bas(400, 257, 48, 'La réaction')],
  },
  {
    id: 'nabilla',
    nom: 'Non mais allô quoi',
    aide: 'Quelque chose d’absolument impensable.',
    w: 400,
    h: 225,
    zones: [choc('La situation', 6, 8, 178, 100), bas(400, 225, 50, 'La réaction')],
  },
  {
    id: 'patrick',
    nom: 'On n’attend pas Patrick ?',
    aide: 'Une arrivée très remarquée.',
    w: 400,
    h: 263,
    zones: [choc('La situation', 246, 8, 148, 92), bas(400, 263, 54, 'La réaction')],
  },
  {
    id: 'dikkenek',
    nom: 'Claudy Focan, Dikkenek',
    aide: 'Un coup de fil mémorable.',
    w: 400,
    h: 324,
    zones: [choc('Au bout du fil', 272, 24, 122, 112), bas(400, 324, 58, 'Sa réponse')],
  },
  {
    id: 'picard',
    nom: 'Captain Picard Facepalm',
    aide: 'Une bêtise à se cacher les yeux.',
    w: 400,
    h: 259,
    zones: [choc('La situation', 6, 8, 194, 86), bas(400, 259, 50, 'La réaction')],
  },
  {
    id: 'scientifique',
    nom: 'Something of a Scientist Myself',
    aide: 'Se vanter d’un talent très relatif.',
    w: 400,
    h: 200,
    zones: [choc('La situation', 6, 6, 160, 84), bas(400, 200, 44, 'Sa réponse')],
  },
  {
    id: 'tom',
    nom: 'Tom Reading the Newspaper',
    aide: 'Une nouvelle qui ne te plaît pas du tout.',
    w: 400,
    h: 184,
    zones: [choc('La nouvelle', 228, 6, 166, 98), bas(400, 184, 42, 'La réaction')],
  },

  // Une légende en bas, pour ne cacher personne.
  {
    id: 'cinema',
    nom: 'Absolute Cinema',
    aide: 'Un moment digne d’un chef-d’œuvre.',
    w: 400,
    h: 310,
    zones: [bas(400, 310, 84, 'La légende')],
  },
  {
    id: 'decu',
    nom: 'Disappointed Fan',
    aide: 'Une déception immense.',
    w: 400,
    h: 272,
    zones: [bas(400, 272, 78, 'La légende')],
  },
  {
    id: 'payes',
    nom: 'You Guys Are Getting Paid?',
    aide: 'Apprendre que les autres ont eu mieux que toi.',
    w: 400,
    h: 275,
    zones: [bas(400, 275, 78, 'La légende')],
  },
  {
    id: 'gros',
    nom: 'On en a gros',
    aide: 'Quand la coupe est pleine.',
    w: 400,
    h: 225,
    zones: [haut(400, 44, 'La situation')],
  },
  {
    id: 'simple',
    nom: 'C’est pas si simple',
    aide: 'Une question qui semblait pourtant facile.',
    w: 353,
    h: 400,
    zones: [bas(353, 198, 60, 'La question')],
  },
  {
    id: 'theorie',
    nom: 'OSS 117, Je connais cette théorie',
    aide: 'Une théorie déjà entendue cent fois.',
    w: 400,
    h: 169,
    zones: [haut(400, 40, 'La théorie')],
  },

  // Les classiques : une phrase en haut, une phrase en bas.
  {
    id: 'squelette',
    nom: 'Waiting Skeleton',
    aide: 'Une attente interminable.',
    w: 296,
    h: 400,
    zones: [haut(296, 46), bas(296, 400, 76)],
  },
  {
    id: 'buzz',
    nom: 'X, X Everywhere',
    aide: 'Quelque chose qu’on voit partout.',
    w: 400,
    h: 272,
    zones: [haut(400, 50), bas(400, 272, 60)],
  },
  {
    id: 'mordor',
    nom: 'One Does Not Simply',
    aide: 'Ce qui n’est jamais aussi simple qu’on le croit.',
    w: 400,
    h: 236,
    zones: [haut(400, 54), bas(400, 236, 54)],
  },
  {
    id: 'bob',
    nom: 'Mocking SpongeBob',
    aide: 'Répéter bêtement ce qu’on vient de te dire.',
    w: 400,
    h: 281,
    zones: [haut(400, 62), bas(400, 281, 58)],
  },
  {
    id: 'arc-en-ciel',
    nom: 'Imagination SpongeBob',
    aide: 'Tout le pouvoir de l’imagination.',
    w: 400,
    h: 293,
    zones: [haut(400, 56), bas(400, 293, 58)],
  },
  {
    id: 'aliens',
    nom: 'Ancient Aliens',
    aide: 'Une théorie douteuse, expliquée avec les mains.',
    w: 400,
    h: 349,
    zones: [haut(400, 58), bas(400, 349, 66)],
  },
  {
    id: 'malin',
    nom: 'Roll Safe',
    aide: 'Un raisonnement imparable, ou pas.',
    w: 400,
    h: 225,
    zones: [haut(400, 50), bas(400, 225, 50)],
  },
  {
    id: 'complot',
    nom: 'Charlie Conspiracy',
    aide: 'Expliquer quelque chose avec beaucoup trop d’énergie.',
    w: 400,
    h: 300,
    zones: [haut(400, 50), bas(400, 300, 62)],
  },
  {
    id: 'django',
    nom: 'Laughing Leo',
    aide: 'Un rire satisfait, et un peu méprisant.',
    w: 400,
    h: 400,
    zones: [haut(400, 56), bas(400, 400, 80)],
  },
  {
    id: 'gatsby',
    nom: 'Leonardo DiCaprio Cheers',
    aide: 'Un toast, à quelqu’un ou à quelque chose.',
    w: 400,
    h: 267,
    zones: [haut(400, 52), bas(400, 267, 58)],
  },
  {
    id: 'fry',
    nom: 'Futurama Fry',
    aide: 'Un doute très sérieux.',
    w: 400,
    h: 300,
    zones: [haut(400, 56), bas(400, 300, 60)],
  },
  {
    id: 'the',
    nom: 'But That’s None of My Business',
    aide: 'Une remarque piquante, mais ça ne te regarde pas.',
    w: 400,
    h: 400,
    zones: [haut(400, 82), bas(400, 400, 80)],
  },
  {
    id: 'maths',
    nom: 'Math Lady',
    aide: 'Un calcul beaucoup trop compliqué.',
    w: 400,
    h: 261,
    zones: [haut(400, 52), bas(400, 261, 54)],
  },
  {
    id: 'mamie',
    nom: 'Grandma Finds the Internet',
    aide: 'Une découverte choquante sur Internet.',
    w: 400,
    h: 300,
    zones: [haut(400, 52), bas(400, 300, 58)],
  },
  {
    id: 'elmo',
    nom: 'Elmo Rise',
    aide: 'Semer le chaos, les bras en l’air.',
    w: 400,
    h: 225,
    zones: [haut(400, 66), bas(400, 225, 50)],
  },
  {
    id: 'salt',
    nom: 'Salt Bae',
    aide: 'Ajouter un petit quelque chose de trop.',
    w: 400,
    h: 400,
    zones: [haut(400, 54), bas(400, 400, 80)],
  },
  {
    id: 'cligne',
    nom: 'Blinking White Guy',
    aide: 'Attends… Quoi ?',
    w: 400,
    h: 246,
    zones: [haut(400, 56), bas(400, 246, 52)],
  },
  {
    id: 'oprah',
    nom: 'Oprah You Get a Car',
    aide: 'Il y en aura pour tout le monde !',
    w: 400,
    h: 299,
    zones: [haut(400, 52), bas(400, 299, 62)],
  },
  {
    id: 'grincheux',
    nom: 'Grumpy Cat',
    aide: 'De mauvaise humeur, et très bien comme ça.',
    w: 325,
    h: 400,
    zones: [haut(325, 60), bas(325, 400, 80)],
  },
  {
    id: 'doge',
    nom: 'Doge',
    aide: 'Un regard en coin qui en dit long.',
    w: 400,
    h: 400,
    zones: [haut(400, 60), bas(400, 400, 80)],
  },
  {
    id: 'megamind',
    nom: 'Megamind Peeking',
    aide: 'Une question un peu gênante.',
    w: 400,
    h: 400,
    zones: [haut(400, 84), bas(400, 400, 62)],
  },
  {
    id: 'arthur',
    nom: 'Arthur, Kaamelott',
    aide: 'La patience a ses limites.',
    w: 400,
    h: 351,
    zones: [haut(400, 48), bas(400, 351, 66)],
  },
  {
    id: 'otis',
    nom: 'Bonne ou mauvaise situation',
    aide: 'Un grand sourire et beaucoup de blabla.',
    w: 400,
    h: 171,
    zones: [haut(400, 40), bas(400, 171, 44)],
  },
  {
    id: 'jacquouille',
    nom: 'Jacquouille, Les Visiteurs',
    aide: 'Un enthousiasme débordant.',
    w: 400,
    h: 335,
    zones: [haut(400, 54), bas(400, 335, 66)],
  },
  {
    id: 'boulette',
    nom: 'C’est la boulette',
    aide: 'Quand tu réalises ta gaffe.',
    w: 400,
    h: 322,
    zones: [haut(400, 44), bas(400, 322, 66)],
  },
  {
    id: 'etchebest',
    nom: 'Philippe Etchebest',
    aide: 'Un rappel à l’ordre musclé.',
    w: 400,
    h: 257,
    zones: [haut(400, 48), bas(400, 257, 54)],
  },
  {
    id: 'dusse',
    nom: 'Jean-Claude Dusse',
    aide: 'Un optimisme à toute épreuve.',
    w: 400,
    h: 300,
    zones: [haut(400, 56), bas(400, 300, 60)],
  },
  {
    id: 'risitas',
    nom: 'El Risitas',
    aide: 'Un fou rire incontrôlable.',
    w: 400,
    h: 225,
    zones: [haut(400, 46), bas(400, 225, 52)],
  },
  {
    id: 'brice',
    nom: 'Brice de Nice',
    aide: 'Une victoire éclatante.',
    w: 293,
    h: 400,
    zones: [haut(293, 60), bas(293, 400, 60)],
  },
]

export const isTemplate = (id: string): boolean => TEMPLATES.some((template) => template.id === id)

export function templateOf(id: string): Template {
  return TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0]
}
