import { useSyncExternalStore } from 'react'
import type { ChairFinishId, HeadsetFinishId, KeyboardFinishId } from '../data/finishes'

/**
 * Acabamento escolhido de cada produto, compartilhado pela experiência 3D, pelo catálogo e pela página
 * de produto. As cenas 3D leem `ref.current` a cada frame (sem re-render); a interface usa o hook.
 */
function store<T extends string>(initial: T) {
  const ref = { current: initial }
  const listeners = new Set<() => void>()
  return {
    ref,
    set(v: T) {
      if (ref.current === v) return
      ref.current = v
      listeners.forEach((l) => l())
    },
    subscribe(l: () => void) {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
  }
}

export const finishStore = {
  keyboard: store<KeyboardFinishId>('obsidian'),
  headset: store<HeadsetFinishId>('graphite'),
  chair: store<ChairFinishId>('graphite'),
}

export type FinishProduct = keyof typeof finishStore

export function useFinish<P extends FinishProduct>(product: P) {
  const s = finishStore[product]
  return useSyncExternalStore(s.subscribe, () => s.ref.current) as (typeof finishStore)[P]['ref']['current']
}
