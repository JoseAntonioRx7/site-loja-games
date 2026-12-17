import { useEffect, useState } from 'react'
import { site } from '../../config/site'
import { linkProps, useRoute } from '../../router'
import { bagCount, useBag, useFavorites } from '../../state/shop'
import { IconBag, IconHeart } from './Icons'

const NAV = [
  { label: 'Experiência', to: '/#experiencia' },
  { label: 'Loja', to: '/loja' },
  { label: 'Drops', to: '/#drops' },
  { label: 'Setup', to: '/#setup' },
  { label: 'Comunidade', to: '/#comunidade' },
]

export function Wordmark() {
  return (
    <span className="wordmark" aria-hidden="true">
      <span className="wordmark__mark" />
      {site.brand}
    </span>
  )
}

export function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const route = useRoute()
  const bag = useBag()
  const favs = useFavorites()
  const count = bagCount(bag)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  useEffect(() => setOpen(false), [route])

  const close = () => setOpen(false)
  const current = (to: string) => (to === '/loja' && (route.name === 'shop' || route.name === 'product') ? 'page' : undefined)

  return (
    <header className={`header ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <a {...linkProps('/', close)} className="header__brand" aria-label={`${site.brand}, página inicial`}>
        <Wordmark />
      </a>
      <nav className="header__nav" aria-label="Principal">
        <ul>
          {NAV.map((item) => (
            <li key={item.to}>
              <a {...linkProps(item.to, close)} aria-current={current(item.to)}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="header__actions">
        <a {...linkProps('/favoritos', close)} className="header__icon" aria-current={route.name === 'favorites' ? 'page' : undefined}>
          <IconHeart filled={favs.length > 0} />
          <span className="sr-only">Favoritos ({favs.length})</span>
        </a>
        <a {...linkProps('/sacola', close)} className="header__icon" aria-current={route.name === 'bag' ? 'page' : undefined}>
          <IconBag />
          {count > 0 && (
            <span className="header__badge" aria-hidden="true">
              {count}
            </span>
          )}
          <span className="sr-only">Sacola ({count} {count === 1 ? 'item' : 'itens'})</span>
        </a>
        <button type="button" className="header__menu" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
          <span className="sr-only">{open ? 'Fechar menu' : 'Abrir menu'}</span>
          <span className="header__menu-line" aria-hidden="true" />
          <span className="header__menu-line" aria-hidden="true" />
        </button>
      </div>
      <div id="mobile-nav" className="header__drawer" hidden={!open}>
        <ul>
          {NAV.map((item) => (
            <li key={item.to}>
              <a {...linkProps(item.to, close)}>{item.label}</a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}
