import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './gsap'

let lenis: Lenis | null = null
let tick: ((time: number) => void) | null = null

/** Rolagem suave (Lenis) sincronizada com o ticker do GSAP/ScrollTrigger. */
export function startSmoothScroll() {
  if (lenis) return lenis
  lenis = new Lenis({ duration: 1.2, smoothWheel: true, wheelMultiplier: 0.85, touchMultiplier: 1.2 })
  lenis.on('scroll', ScrollTrigger.update)
  tick = (time: number) => lenis?.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return lenis
}

export function stopSmoothScroll() {
  if (tick) gsap.ticker.remove(tick)
  lenis?.destroy()
  lenis = null
  tick = null
}

/** Rola até uma posição (Lenis quando ativo; nativo caso contrário). */
export function scrollToY(y: number, immediate = false) {
  if (lenis) lenis.scrollTo(y, { immediate, duration: 1.8 })
  else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' })
}

export function scrollToSelector(selector: string) {
  const el = document.querySelector(selector)
  if (!el) return
  const y = el.getBoundingClientRect().top + window.scrollY - 64
  scrollToY(y)
}
