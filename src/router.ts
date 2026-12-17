import { useSyncExternalStore } from 'react'
import type { CategoryId } from './data/products'

/**
 * Roteador mínimo (History API) — sem dependência extra.
 * Rotas: /  ·  /loja  ·  /loja/:categoria  ·  /produto/:slug  ·  /sacola  ·  /favoritos  ·  /politicas
 * Em hospedagem estática, configure o fallback para index.html (public/_redirects e 404.html já incluídos).
 */

export type Route =
  | { name: 'home'; hash?: string }
  | { name: 'shop'; category?: CategoryId | string }
  | { name: 'product'; slug: string }
  | { name: 'bag' }
  | { name: 'favorites' }
  | { name: 'policies' }
  | { name: 'notfound' }

export function parse(path: string, hash = ''): Route {
  const parts = path.replace(/\/+$/, '').split('/').filter(Boolean).map(decodeURIComponent)
  if (parts.length === 0) return { name: 'home', hash: hash.replace('#', '') || undefined }
  if (parts[0] === 'loja') return { name: 'shop', category: parts[1] }
  if (parts[0] === 'produto' && parts[1]) return { name: 'product', slug: parts[1] }
  if (parts[0] === 'sacola') return { name: 'bag' }
  if (parts[0] === 'favoritos') return { name: 'favorites' }
  if (parts[0] === 'politicas') return { name: 'policies' }
  return { name: 'notfound' }
}

const listeners = new Set<() => void>()
let snapshot = `${location.pathname}${location.search}${location.hash}`
const emit = () => {
  snapshot = `${location.pathname}${location.search}${location.hash}`
  listeners.forEach((l) => l())
}
window.addEventListener('popstate', emit)

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  const url = new URL(to, location.origin)
  // Mantém parâmetros de teste (?motion=full, ?quality=) entre páginas
  for (const k of ['motion', 'quality']) {
    const v = new URLSearchParams(location.search).get(k)
    if (v && !url.searchParams.has(k)) url.searchParams.set(k, v)
  }
  const next = url.pathname + url.search + url.hash
  if (next === location.pathname + location.search + location.hash) return
  if (opts.replace) history.replaceState(null, '', next)
  else history.pushState(null, '', next)
  emit()
}

export function useRoute(): Route {
  const key = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => snapshot,
  )
  const url = new URL(key, location.origin)
  return parse(url.pathname, url.hash)
}

/** Parâmetros de busca atuais (reativos à navegação). */
export function useSearchParams() {
  const key = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => snapshot,
  )
  return new URL(key, location.origin).searchParams
}

/** Props para um <a> interno: mantém o link real (abrir em nova aba funciona) e navega sem recarregar. */
export function linkProps(to: string, onNavigate?: () => void) {
  return {
    href: to,
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      onNavigate?.()
      navigate(to)
    },
  }
}
