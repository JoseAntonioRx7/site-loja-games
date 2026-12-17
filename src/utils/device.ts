import type { Quality } from '../three/core/quality'

let webglCache: boolean | null = null

export function hasWebGL(): boolean {
  if (webglCache !== null) return webglCache
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    webglCache = !!gl
    const lose = gl && (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')
    lose?.loseContext()
  } catch {
    webglCache = false
  }
  return webglCache
}

/**
 * Qualidade da cena 3D. `?quality=high|low` na URL força um modo (útil para testes).
 * Celulares e máquinas modestas recebem a versão leve: menos resolução e sem reflexo no chão.
 */
export function detectQuality(): Quality {
  if (typeof window === 'undefined') return 'low'
  const forced = new URLSearchParams(window.location.search).get('quality')
  if (forced === 'high' || forced === 'low') return forced
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const small = window.innerWidth < 900
  const nav = navigator as Navigator & { deviceMemory?: number }
  const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4
  const fewCores = (navigator.hardwareConcurrency ?? 8) <= 4
  return (coarse && small) || lowMem || fewCores ? 'low' : 'high'
}

/** `?motion=full` ignora a preferência de movimento reduzido (apenas para testes). */
export function forceFullMotion() {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('motion') === 'full'
}
