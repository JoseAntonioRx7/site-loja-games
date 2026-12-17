import { useSyncExternalStore } from 'react'

/** Aviso curto e único (ex.: "Adicionado à sacola"). Lido por leitores de tela via role="status". */
let current: { id: number; text: string } | null = null
let timer = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function toast(text: string) {
  current = { id: Date.now(), text }
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    current = null
    emit()
  }, 2600)
  emit()
}

export const useToast = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
