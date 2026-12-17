import { useSyncExternalStore } from 'react'
import { productById } from '../data/products'

/**
 * Sacola e favoritos no navegador (localStorage). Não há checkout: a sacola termina num contato
 * com o atendimento da loja. Nenhum dado é enviado a servidores.
 */

export interface BagLine {
  id: string
  qty: number
  finish?: string
}

const KEY_BAG = 'mg.bag.v1'
const KEY_FAV = 'mg.fav.v1'
const MAX_QTY = 5

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

let bag: BagLine[] = load<BagLine[]>(KEY_BAG, []).filter((l) => productById(l.id))
let favs: string[] = load<string[]>(KEY_FAV, []).filter((id) => productById(id))
const listeners = new Set<() => void>()

function commit() {
  try {
    localStorage.setItem(KEY_BAG, JSON.stringify(bag))
    localStorage.setItem(KEY_FAV, JSON.stringify(favs))
  } catch {
    /* modo privado: segue só em memória */
  }
  listeners.forEach((l) => l())
}

// Sincroniza entre abas
window.addEventListener('storage', (e) => {
  if (e.key === KEY_BAG) bag = load(KEY_BAG, [])
  if (e.key === KEY_FAV) favs = load(KEY_FAV, [])
  listeners.forEach((l) => l())
})

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const shop = {
  add(id: string, finish?: string, qty = 1) {
    const line = bag.find((l) => l.id === id && l.finish === finish)
    if (line) bag = bag.map((l) => (l === line ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l))
    else bag = [...bag, { id, finish, qty: Math.min(MAX_QTY, qty) }]
    commit()
  },
  setQty(index: number, qty: number) {
    bag = bag.map((l, i) => (i === index ? { ...l, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : l))
    commit()
  },
  remove(index: number) {
    bag = bag.filter((_l, i) => i !== index)
    commit()
  },
  clear() {
    bag = []
    commit()
  },
  toggleFav(id: string) {
    favs = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]
    commit()
  },
  maxQty: MAX_QTY,
}

export const useBag = () => useSyncExternalStore(subscribe, () => bag)
export const useFavorites = () => useSyncExternalStore(subscribe, () => favs)
export const bagCount = (lines: BagLine[]) => lines.reduce((n, l) => n + l.qty, 0)
export const bagTotal = (lines: BagLine[]) => lines.reduce((n, l) => n + (productById(l.id)?.price ?? 0) * l.qty, 0)
