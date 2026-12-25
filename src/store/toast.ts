import { create } from 'zustand'

export interface Toast {
  id: number
  text: string
}

export const useToasts = create<{ items: Toast[] }>(() => ({ items: [] }))

let nextId = 1

export function toast(text: string): void {
  const item = { id: nextId++, text }
  useToasts.setState(({ items }) => ({ items: [...items.slice(-1), item] }))
  setTimeout(() => {
    useToasts.setState(({ items }) => ({ items: items.filter(({ id }) => id !== item.id) }))
  }, 2_800)
}
