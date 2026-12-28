/**
 * Les photos des mèmes, telles que tout Internet les connaît. Elles sont livrées
 * avec le jeu : ni lien mort, ni connexion nécessaire. Chacune porte
 * l'identifiant de son modèle, et rien n'est jamais écrit dessus d'avance.
 */
const files = import.meta.glob<string>('./photos/*.{jpg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const PHOTOS: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.replace(/^.*\/|\.\w+$/g, ''), url]),
)
