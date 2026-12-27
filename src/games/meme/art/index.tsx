import type { ComponentType } from 'react'
import type { TemplateId } from '../templates'
import { Astronautes, Malin, Panique, Pioche, Poignee, Sortie, Squelette, Velo } from './deux'
import { Affaires, Chic, Costaud, Miroir, Papillon, Philo, Singe, Tombe } from './trois'
import { Avis, Boutons, Cerveau, Chat, Choc, Distrait, Incendie, Refus } from './un'

/** Un dessin original par modèle. Aucune image à télécharger. */
export const ART: Record<TemplateId, ComponentType> = {
  boutons: Boutons,
  refus: Refus,
  distrait: Distrait,
  avis: Avis,
  incendie: Incendie,
  cerveau: Cerveau,
  chat: Chat,
  choc: Choc,
  sortie: Sortie,
  astronautes: Astronautes,
  poignee: Poignee,
  velo: Velo,
  pioche: Pioche,
  squelette: Squelette,
  panique: Panique,
  malin: Malin,
  singe: Singe,
  affaires: Affaires,
  costaud: Costaud,
  miroir: Miroir,
  papillon: Papillon,
  philo: Philo,
  chic: Chic,
  tombe: Tombe,
}
