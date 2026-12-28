import type { PlayMode } from '@/core/engine'
import { GAME_IDS, type AnyModule, type GameId } from './types'

export interface GameInfo {
  id: GameId
  name: string
  /** Accroche affichée sur la carte du jeu. */
  tagline: string
  /** Couleur de l'enseigne. */
  accent: string
  modes: PlayMode[]
  min: number
  max: number
  /** Se joue aussi sans saisir de prénoms. */
  nameless?: true
  /** Durée indicative. */
  duration: string
  rules: { title: string; text: string }[]
  load(): Promise<AnyModule>
}

export const GAMES: Record<GameId, GameInfo> = {
  undercover: {
    id: 'undercover',
    name: 'Undercover',
    tagline: 'Un mot secret. Un intrus. Beaucoup de mauvaise foi.',
    accent: '#ff5d9e',
    modes: ['local', 'online'],
    min: 3,
    max: 16,
    duration: '15 min',
    rules: [
      {
        title: 'Un mot chacun',
        text: 'Les civils reçoivent tous le même mot. L’undercover reçoit un mot voisin, sans le savoir. Mr. White ne reçoit rien et doit bluffer.',
      },
      {
        title: 'Un indice par tour',
        text: 'Chacun décrit son mot en une expression courte. Assez clair pour rassurer les alliés, assez vague pour ne pas aider Mr. White.',
      },
      {
        title: 'On vote',
        text: 'Débattez, puis éliminez un joueur. Son rôle est révélé. Mr. White éliminé a une dernière chance : s’il devine le mot des civils, il gagne.',
      },
      {
        title: 'La victoire',
        text: 'Les civils gagnent quand tous les intrus sont dehors. Les intrus gagnent s’il ne reste plus qu’un civil. Points : civils 2, Mr. White 6, undercover 10.',
      },
    ],
    load: () => import('./undercover').then((m) => m.default),
  },
  bombe: {
    id: 'bombe',
    name: 'La Bombe',
    tagline: 'Réponds. Passe. Prie.',
    accent: '#ff6b3d',
    modes: ['local', 'online'],
    min: 2,
    max: 16,
    duration: '10 min',
    rules: [
      {
        title: 'La mèche est allumée',
        text: 'Un défi s’affiche et un minuteur caché démarre. Personne ne sait quand ça explose.',
      },
      {
        title: 'Une réponse, on passe',
        text: 'Donne une bonne réponse à voix haute, puis appuie pour passer la bombe. Pas le droit de répéter ce qui a déjà été dit.',
      },
      {
        title: 'Boum',
        text: 'Celui qui tient la bombe à l’explosion perd une vie. Le dernier survivant gagne la partie.',
      },
    ],
    load: () => import('./bombe').then((m) => m.default),
  },
  'faux-artiste': {
    id: 'faux-artiste',
    name: 'Le Faux Artiste',
    tagline: 'Un dessin à plusieurs mains. L’une d’elles improvise.',
    accent: '#22d9e6',
    modes: ['local', 'online'],
    min: 3,
    max: 16,
    duration: '10 min',
    rules: [
      {
        title: 'Un sujet secret',
        text: 'Tout le monde connaît le sujet, sauf l’imposteur, qui ne voit que la catégorie.',
      },
      {
        title: 'Un trait chacun',
        text: 'À tour de rôle, chacun ajoute un trait au même dessin. Montre que tu sais, sans offrir la réponse à l’imposteur.',
      },
      {
        title: 'On accuse',
        text: 'Votez pour l’imposteur. S’il n’est pas démasqué, il gagne. S’il l’est, il peut encore tout renverser en devinant le sujet.',
      },
    ],
    load: () => import('./faux-artiste').then((m) => m.default),
  },
  'times-up': {
    id: 'times-up',
    name: 'Time’s Up Express',
    tagline: 'Trois manches, les mêmes cartes, de moins en moins de mots.',
    accent: '#ffc940',
    modes: ['local'],
    min: 4,
    max: 16,
    nameless: true,
    duration: '25 min',
    rules: [
      {
        title: 'Manche 1 : on parle',
        text: 'Fais deviner un maximum de cartes à ton équipe. Tout est permis, sauf dire le mot, le traduire ou l’épeler.',
      },
      {
        title: 'Manche 2 : un seul mot',
        text: 'Les mêmes cartes reviennent. Tu n’as droit qu’à un mot par carte, et ton équipe à une seule réponse.',
      },
      {
        title: 'Manche 3 : on mime',
        text: 'Toujours les mêmes cartes, mais plus un son. Gestes et bruitages sans parole uniquement.',
      },
      {
        title: 'Le score',
        text: 'Un point par carte trouvée. Une carte passée revient plus tard dans la manche.',
      },
    ],
    load: () => import('./times-up').then((m) => m.default),
  },
  'qui-pourrait': {
    id: 'qui-pourrait',
    name: 'Qui pourrait…',
    tagline: 'Tout le monde vote. Personne n’est épargné.',
    accent: '#b48cff',
    modes: ['local', 'online'],
    min: 3,
    max: 16,
    duration: '15 min',
    rules: [
      {
        title: 'Une question',
        text: '« Qui pourrait oublier son propre anniversaire ? » Pense à la personne autour de la table qui colle le mieux.',
      },
      {
        title: 'Un vote',
        text: 'Chacun son téléphone : vote en secret, les pourcentages tombent ensuite. Un seul téléphone : à trois, tout le monde pointe du doigt.',
      },
      {
        title: 'Une réputation',
        text: 'À la fin, on découvre qui a été le plus désigné, et qui lit le mieux dans les pensées du groupe.',
      },
    ],
    load: () => import('./qui-pourrait').then((m) => m.default),
  },
  'telephone-dessine': {
    id: 'telephone-dessine',
    name: 'Téléphone Dessiné',
    tagline: 'Phrase, dessin, phrase, dessin… catastrophe.',
    accent: '#a5ee4b',
    modes: ['online', 'local'],
    min: 3,
    max: 12,
    duration: '15 min',
    rules: [
      {
        title: 'Une phrase absurde',
        text: 'Chacun écrit une phrase, ou laisse le hasard choisir. Elle part chez le voisin.',
      },
      {
        title: 'On dessine, on décrit',
        text: 'Tu reçois une phrase : dessine-la. Tu reçois un dessin : décris-le. Tu ne vois jamais ce qui s’est passé avant.',
      },
      {
        title: 'L’album',
        text: 'À la fin, chaque chaîne défile du début à la fin. C’est là qu’on comprend où tout a dérapé.',
      },
    ],
    load: () => import('./telephone-dessine').then((m) => m.default),
  },
  'petit-bac': {
    id: 'petit-bac',
    name: 'Le Petit Bac',
    tagline: 'Une lettre, six catégories, zéro pitié.',
    accent: '#3ee6a0',
    modes: ['online', 'local'],
    min: 2,
    max: 12,
    duration: '15 min',
    rules: [
      {
        title: 'La lettre tombe',
        text: 'Trouve un mot qui commence par cette lettre dans chacune des six catégories, avant la fin du temps.',
      },
      {
        title: 'On juge ensemble',
        text: 'Les réponses défilent catégorie par catégorie. Pouce vert, pouce rouge : la majorité des autres joueurs tranche. Personne ne juge sa propre réponse.',
      },
      {
        title: 'Les points',
        text: 'Une réponse que personne d’autre n’a donnée vaut 2 points. En double, elle vaut 1 point.',
      },
    ],
    load: () => import('./petit-bac').then((m) => m.default),
  },
  'loup-garou': {
    id: 'loup-garou',
    name: 'Loup-Garou Express',
    tagline: 'Une seule nuit. Un seul vote. Aucun ami.',
    accent: '#7ea6ff',
    modes: ['online', 'local'],
    min: 3,
    max: 12,
    duration: '10 min',
    rules: [
      {
        title: 'La nuit',
        text: 'Chacun découvre sa carte. Trois cartes restent au centre. Les loups se reconnaissent, la voyante espionne, le voleur échange sa carte avec celle d’un autre.',
      },
      {
        title: 'Le réveil',
        text: 'Ta carte a peut-être changé pendant ton sommeil. Seule l’insomniaque vérifie la sienne au petit matin.',
      },
      {
        title: 'Le débat',
        text: 'Quelques minutes pour parler, mentir, accuser. Il n’y aura qu’un vote.',
      },
      {
        title: 'Le verdict',
        text: 'Le village gagne si un loup est éliminé. Les loups gagnent s’ils survivent tous. Le tanneur gagne seulement s’il est éliminé.',
      },
    ],
    load: () => import('./loup-garou').then((m) => m.default),
  },
  'bataille-navale': {
    id: 'bataille-navale',
    name: 'Bataille Navale',
    tagline: 'Une seule mer, plusieurs flottes, aucun allié.',
    accent: '#38b6ff',
    modes: ['local', 'online'],
    min: 2,
    max: 8,
    duration: '10 min',
    rules: [
      {
        title: 'Une mer pour tous',
        text: 'Chacun cache sa flotte sur la même grille. Tu ne vois que tes bateaux et les cases déjà frappées. Deux flottes peuvent se croiser au même endroit sans le savoir.',
      },
      {
        title: 'Feu !',
        text: 'Vise une case et tire. L’obus touche tout ce qui s’y trouve, tes propres bateaux compris. Une case ne se frappe qu’une fois.',
      },
      {
        title: 'Salves et radar',
        text: 'En salve, tout le monde verrouille sa case et les obus partent ensemble. Une fois par partie, le radar compte les cases ennemies autour d’un point au lieu de tirer.',
      },
      {
        title: 'La tempête',
        text: 'Quand la partie s’éternise, la foudre s’en mêle et frappe au hasard, de plus en plus fort.',
      },
      {
        title: 'Coulé, tu regardes',
        text: 'Sans bateau à flot, tu passes spectateur et tu vois toute la mer. La dernière flotte gagne. Points : touché 1, coulé 2 de plus, survie 5.',
      },
    ],
    load: () => import('./bataille-navale').then((m) => m.default),
  },
  insight: {
    id: 'insight',
    name: 'Insight',
    tagline: 'Tu crois connaître tes amis ? Prouve-le.',
    accent: '#ee82ff',
    modes: ['local', 'online'],
    min: 2,
    max: 12,
    duration: '15 min',
    rules: [
      {
        title: 'Qui a écrit ça ?',
        text: 'Tout le monde répond en secret à la même question. Les réponses s’étalent sans signature : relie chacune à son auteur. 1 point par visage retrouvé.',
      },
      {
        title: 'Devine sa réponse',
        text: 'Une seule personne répond pour de vrai, les autres parient sur ce qu’elle a écrit. 2 points si tu vois juste, et 1 pour elle si quelqu’un l’a percée à jour.',
      },
      {
        title: 'Le portrait',
        text: 'Une question sur l’un de vous. Les réponses sont anonymes et la personne concernée choisit sa préférée. 2 points pour son auteur.',
      },
      {
        title: 'Qui d’entre nous ?',
        text: 'Désignez quelqu’un, tous en même temps. 1 point si tu as suivi la majorité. La personne désignée a le droit de se défendre.',
      },
      {
        title: 'Débattez',
        text: 'L’hôte révèle les réponses à son rythme. Prenez le temps : les meilleures histoires commencent là.',
      },
    ],
    load: () => import('./insight').then((m) => m.default),
  },
  meme: {
    id: 'meme',
    name: 'Make It Meme',
    tagline: 'Une image, une légende, aucune dignité.',
    accent: '#ffe94d',
    modes: ['local', 'online'],
    min: 3,
    max: 12,
    duration: '15 min',
    rules: [
      {
        title: 'Une image pour tous',
        text: 'À chaque manche, tout le monde reçoit le même modèle de mème, parfois avec un thème imposé.',
      },
      {
        title: 'Écris ta légende',
        text: 'Touche une zone de l’image et écris ce qui te passe par la tête. Une seule zone remplie suffit.',
      },
      {
        title: 'Vote sans pitié',
        text: 'Les mèmes défilent un par un, sans nom. Génial vaut 2 points, Bof en vaut 1, Nul n’en vaut aucun. Tu ne votes jamais pour le tien.',
      },
      {
        title: 'Monte sur le podium',
        text: 'Les auteurs se dévoilent à la fin de la manche. Garde tes chefs-d’œuvre en image avant de partir.',
      },
    ],
    load: () => import('./meme').then((m) => m.default),
  },
  'blanc-manger': {
    id: 'blanc-manger',
    name: 'Blanc-Manger Coco',
    tagline: 'Une phrase à trou, une main indéfendable.',
    accent: '#f2ecff',
    modes: ['local', 'online'],
    min: 3,
    max: 12,
    duration: '25 min',
    rules: [
      {
        title: 'Un Maître par manche',
        text: 'Le Maître lit la carte bleue, une phrase à un ou deux trous. Le rôle tourne à chaque manche.',
      },
      {
        title: 'Choisis ta carte blanche',
        text: 'Les autres complètent la phrase avec une carte de leur main, en secret. Deux trous ? Deux cartes, dans l’ordre. Une fois par partie, tu peux changer toute ta main.',
      },
      {
        title: 'Le Maître tranche',
        text: 'Les réponses sont mélangées et lues une par une, sans nom. La plus drôle rapporte un point.',
      },
      {
        title: 'Le Hasard s’invite',
        text: 'Si tu l’actives, une carte tirée du paquet se glisse parmi les réponses. Si elle gagne, honte à la tablée.',
      },
    ],
    load: () => import('./blanc-manger').then((m) => m.default),
  },
}

export const GAME_LIST: GameInfo[] = GAME_IDS.map((id) => GAMES[id])

const loaded = new Map<GameId, Promise<AnyModule>>()

/** Charge un jeu une seule fois. Un échec réseau n'est pas mémorisé. */
export function loadGame(id: GameId): Promise<AnyModule> {
  let promise = loaded.get(id)
  if (!promise) {
    promise = GAMES[id].load().catch((error: unknown) => {
      loaded.delete(id)
      throw error
    })
    loaded.set(id, promise)
  }
  return promise
}
