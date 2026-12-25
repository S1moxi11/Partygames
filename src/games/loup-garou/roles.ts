import type { Camp, Role } from './engine'

export interface RoleInfo {
  nom: string
  emoji: string
  /** Rappel du but et du pouvoir. */
  texte: string
  tone: string
}

export const ROLES: Record<Role, RoleInfo> = {
  loup: {
    nom: 'Loup-Garou',
    emoji: '🐺',
    texte: 'Mens, accuse, survis. Les loups gagnent si aucun d’eux n’est éliminé.',
    tone: 'text-bad',
  },
  voyante: {
    nom: 'Voyante',
    emoji: '🔮',
    texte: 'Tu peux regarder la carte d’une personne, ou deux cartes du centre.',
    tone: 'text-accent',
  },
  voleur: {
    nom: 'Voleur',
    emoji: '🦝',
    texte: 'Échange ta carte avec celle de quelqu’un. Tu deviens ce que tu voles.',
    tone: 'text-accent',
  },
  insomniaque: {
    nom: 'Insomniaque',
    emoji: '🦉',
    texte: 'Au petit matin, tu vérifies si ta carte a changé pendant la nuit.',
    tone: 'text-accent',
  },
  tanneur: {
    nom: 'Tanneur',
    emoji: '🪦',
    texte: 'Tu en as assez de la vie : tu gagnes seulement si le village t’élimine.',
    tone: 'text-warn',
  },
  villageois: {
    nom: 'Villageois',
    emoji: '🧑‍🌾',
    texte: 'Aucun pouvoir, juste du bon sens. Trouve un loup.',
    tone: 'text-good',
  },
}

export const VICTORIES: Record<Camp, string> = {
  village: 'Le village gagne',
  loups: 'Les loups gagnent',
  tanneur: 'Le tanneur gagne',
}
