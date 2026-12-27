/**
 * Contrat commun à tous les jeux.
 *
 * Un moteur est une suite de fonctions pures : il ne connaît ni React, ni le
 * réseau. Le même moteur tourne sur un seul téléphone (mode « local ») et chez
 * l'hôte d'un salon (mode « online »). L'interface ne reçoit que la « vue »,
 * déjà débarrassée des secrets des autres joueurs.
 */

export type PlayerId = string

export interface Player {
  id: PlayerId
  name: string
  avatar: string
  color: string
  /** Empreinte du selfie. Sans elle, l'avatar le remplace. */
  photo?: string
}

export type PlayMode = 'local' | 'online'

export type Scores = Record<PlayerId, number>

/** Tire n éléments en évitant ceux déjà vus pendant les soirées précédentes. */
export type Draw = <T>(
  deck: string,
  items: readonly T[],
  count: number,
  keyOf: (item: T) => string,
) => T[]

export interface Ctx {
  /** Horloge de référence : celle de l'hôte (ou du téléphone unique). */
  now: number
  rng: () => number
  mode: PlayMode
  draw: Draw
}

export interface ActionCtx extends Ctx {
  /** Auteur de l'action. `null` : la tablée, en mode 1 téléphone. */
  by: PlayerId | null
  /** L'auteur anime la partie (hôte du salon, ou téléphone unique). */
  host: boolean
}

/** Demande de passer le téléphone à quelqu'un avant un écran secret. */
export interface Handoff {
  to: PlayerId
  /** Change à chaque étape : un même joueur peut recevoir l'appareil deux fois. */
  key: string
  /** Ce qui l'attend, affiché sur l'écran de passage. */
  why: string
}

/** Actions communes, comprises par tous les moteurs. */
export type CommonAction =
  /** Le joueur désigné a pris le téléphone en main (mode 1 téléphone). */
  | { type: 'taken' }
  /** L'animateur n'attend plus les retardataires. */
  | { type: 'force' }

export interface BaseView {
  phase: string
  /** Joueurs dont on attend une action. Vide sur un écran collectif. */
  waiting: PlayerId[]
  scores: Scores
}

/** Ce qu'une manche transmet à la suivante. */
export interface Carry {
  scores: Scores
  /** Numéro de la manche qui commence, à partir de 1. */
  round: number
}

export interface GameEngine<S extends { scores: Scores }, A, V extends BaseView, C> {
  /** Démarre une manche. */
  create(players: Player[], config: C, ctx: Ctx, carry: Carry): S
  /** Doit renvoyer le même objet quand l'action est refusée. */
  reduce(state: S, action: A | CommonAction, ctx: ActionCtx): S
  /** Appelé plusieurs fois par seconde pour les minuteurs. */
  tick?(state: S, ctx: Ctx): S
  view(state: S, viewer: PlayerId | null, mode: PlayMode): V
  /** Mode 1 téléphone : prochain joueur à qui passer l'appareil. */
  handoff?(state: S): Handoff | null
}
