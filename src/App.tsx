import { lazy, Suspense, useEffect } from 'react'
import { useRoute } from './router'
import { startSmoothScroll, stopSmoothScroll, scrollToSelector } from './animations/smoothScroll'
import { ScrollTrigger } from './animations/gsap'
import { forceFullMotion } from './utils/device'
import { Header } from './components/layout/Header'
import { Footer } from './components/layout/Footer'
import { Toast } from './components/ui/Toast'
import { HomePage } from './pages/HomePage'
import './styles/layout.css'
import './styles/experience.css'

const ShopPage = lazy(() => import('./pages/ShopPage'))
const ProductPage = lazy(() => import('./pages/ProductPage'))
const BagPage = lazy(() => import('./pages/BagPage'))
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'))
const PoliciesPage = lazy(() => import('./pages/PoliciesPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

export default function App() {
  const route = useRoute()

  // Rolagem suave só na página inicial e sem preferência por movimento reduzido
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches && !forceFullMotion()
    if (route.name === 'home' && !reduced) startSmoothScroll()
    else stopSmoothScroll()
    return () => stopSmoothScroll()
  }, [route.name])

  // Troca de página: topo ou âncora; recalcula os gatilhos de scroll
  useEffect(() => {
    const hash = route.name === 'home' ? route.hash : undefined
    if (hash) {
      const id = window.setTimeout(() => scrollToSelector(`#${hash}`), 80)
      return () => window.clearTimeout(id)
    }
    window.scrollTo(0, 0)
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 120)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.name, route.name === 'product' ? route.slug : route.name === 'shop' ? route.category : ''])

  let page
  switch (route.name) {
    case 'home':
      page = <HomePage />
      break
    case 'shop':
      page = <ShopPage category={route.category} />
      break
    case 'product':
      page = <ProductPage slug={route.slug} />
      break
    case 'bag':
      page = <BagPage />
      break
    case 'favorites':
      page = <FavoritesPage />
      break
    case 'policies':
      page = <PoliciesPage />
      break
    default:
      page = <NotFoundPage />
  }

  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Header />
      <main id="conteudo" tabIndex={-1}>
        <Suspense fallback={<div className="page-loading" role="status">Carregando</div>}>{page}</Suspense>
      </main>
      <Footer />
      <Toast />
    </>
  )
}
