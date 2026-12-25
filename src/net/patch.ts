/**
 * Différences entre deux états JSON.
 *
 * L'hôte n'envoie que ce qui a changé. Côté invité, les branches intactes
 * gardent la même référence : React ne redessine donc pas les dessins déjà
 * affichés quand un simple compteur bouge.
 */

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }

type Path = (string | number)[]

export type Op =
  | ['=', Path, Json] // remplace la valeur
  | ['-', Path] // supprime la clé
  | ['#', Path, number] // raccourcit un tableau

/** Copie en JSON pur : supprime les `undefined` et détache les références. */
export function toJson(value: unknown): Json {
  return JSON.parse(JSON.stringify(value ?? null)) as Json
}

function isObject(value: Json | undefined): value is { [key: string]: Json } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function collect(before: Json, after: Json, path: Path, ops: Op[]): void {
  if (before === after) return

  if (Array.isArray(before) && Array.isArray(after)) {
    const shared = Math.min(before.length, after.length)
    for (let i = 0; i < shared; i++) collect(before[i]!, after[i]!, [...path, i], ops)
    for (let i = shared; i < after.length; i++) ops.push(['=', [...path, i], after[i]!])
    if (after.length < before.length) ops.push(['#', path, after.length])
    return
  }

  if (isObject(before) && isObject(after)) {
    for (const key of Object.keys(before)) {
      if (!Object.hasOwn(after, key)) ops.push(['-', [...path, key]])
    }
    for (const [key, value] of Object.entries(after)) {
      if (Object.hasOwn(before, key)) collect(before[key]!, value, [...path, key], ops)
      else ops.push(['=', [...path, key], value])
    }
    return
  }

  ops.push(['=', path, after])
}

export function diff(before: Json, after: Json): Op[] {
  const ops: Op[] = []
  collect(before, after, [], ops)
  return ops
}

function update(node: Json | undefined, op: Op, depth: number): Json {
  const path = op[1]

  if (depth === path.length) {
    if (op[0] === '=') return op[2]
    if (op[0] === '#') {
      if (!Array.isArray(node)) throw new Error('patch : tableau attendu')
      return node.slice(0, op[2])
    }
    throw new Error('patch : suppression de la racine')
  }

  const key = path[depth]!

  if (Array.isArray(node)) {
    if (typeof key !== 'number' || key > node.length) throw new Error('patch : index invalide')
    const copy = node.slice()
    copy[key] = update(node[key], op, depth + 1)
    return copy
  }

  if (!isObject(node)) throw new Error('patch : chemin introuvable')

  if (op[0] === '-' && depth === path.length - 1) {
    const { [key]: _removed, ...rest } = node
    return rest
  }
  return { ...node, [key]: update(node[key], op, depth + 1) }
}

/** Applique les opérations sans modifier `root`. Lève une erreur si elles ne collent pas. */
export function applyOps(root: Json, ops: readonly Op[]): Json {
  return ops.reduce<Json>((node, op) => update(node, op, 0), root)
}
