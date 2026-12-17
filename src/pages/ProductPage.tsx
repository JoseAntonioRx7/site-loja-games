import { lazy, Suspense, useEffect, useState } from 'react'
import { CATEGORIES, PRODUCTS, productBySlug } from '../data/products'
import { finishLabel } from '../data/finishes'
import { currentDrop } from '../data/drops'
import { linkProps } from '../router'
import { shop } from '../state/shop'
import { finishStore, useFinish } from '../state/finish'
import { toast } from '../state/toast'
import { contactHref } from '../utils/contact'
import { hasWebGL } from '../utils/device'
import { Availability, Price, ProductTile } from '../components/shop/ProductTile'
import { FavButton } from '../components/shop/FavButton'
import { Img } from '../components/ui/Img'
import NotFoundPage from './NotFoundPage'
import '../styles/shop.css'

const ProductViewer = lazy(() => import('../components/shop/ProductViewer'))
const FINISH_STORE = { keyboard: 'keyboard', headset: 'headset', chair: 'chair' } as const

export default function ProductPage({ slug }: { slug: string }) {
  const product = productBySlug(slug)
  const [view, setView] = useState(0) // índice da imagem; -1 = 3D
  const [qty, setQty] = useState(1)
  const storeKey = product?.model && product.model !== 'mouse' ? FINISH_STORE[product.model] : null
  const storeFinish = useFinish(storeKey ?? 'keyboard')

  useEffect(() => {
    setView(0)
    setQty(1)
    if (product) document.title = `${product.name} · Model Gaming`
  }, [product])

  if (!product) return <NotFoundPage />

  const cat = CATEGORIES.find((c) => c.id === product.category)!
  const finishes = product.finishes ?? []
  const multi = finishes.length > 1 && !!storeKey
  const finish = multi ? (finishes.includes(storeFinish) ? storeFinish : finishes[0]) : finishes[0]
  const buyable = product.availability === 'disponivel' || product.availability === 'pre-venda'
  const related = PRODUCTS.filter((p) => p.category === product.category && p.id !== product.id)
    .concat(PRODUCTS.filter((p) => p.category !== product.category && p.collection === product.collection && p.id !== product.id))
    .slice(0, 4)
  const contact = contactHref(`Olá! Tenho uma dúvida sobre o ${product.name}${finish ? ` (${finishLabel(finish)})` : ''}.`)
  const can3D = !!product.model && hasWebGL()

  const add = () => {
    shop.add(product.id, finish, qty)
    toast(`${product.name} adicionado à sacola`)
  }

  return (
    <div className="page product">
      <div className="container">
        <p className="crumbs">
          <a {...linkProps('/')}>Início</a> / <a {...linkProps('/loja')}>Loja</a> / <a {...linkProps(`/loja/${cat.id}`)}>{cat.label}</a> / {product.name}
        </p>
        <div className="product__grid">
          <section className="gallery" aria-label="Imagens do produto">
            <div className="gallery__stage">
              {view === -1 && can3D ? (
                <div className="viewer">
                  <Suspense fallback={<p className="viewer__loading">Carregando o modelo 3D…</p>}>
                    <ProductViewer product={product} />
                  </Suspense>
                  <p className="viewer__hint">Arraste para girar · role para aproximar</p>
                </div>
              ) : (
                <Img key={product.images[view]} src={product.images[Math.max(0, view)]} alt={`${product.name}, imagem ${view + 1}`} width={800} height={1000} eager />
              )}
            </div>
            <div className="gallery__thumbs" role="group" aria-label="Escolher vista">
              {product.images.map((src, i) => (
                <button key={src} type="button" className="thumb" aria-pressed={view === i} aria-label={`Imagem ${i + 1}`} onClick={() => setView(i)}>
                  <Img src={src} alt="" width={800} height={1000} />
                </button>
              ))}
              {can3D && (
                <button type="button" className="thumb thumb--3d" aria-pressed={view === -1} onClick={() => setView(-1)}>
                  Ver em 3D
                </button>
              )}
            </div>
          </section>

          <section className="buy" aria-labelledby="product-name">
            <p className="buy__cat">
              {cat.label} · Coleção {product.collection}
            </p>
            <h1 id="product-name" className="display display--md">
              {product.name}
            </h1>
            <p className="buy__tagline">{product.tagline}</p>
            <div className="buy__price">
              <Price value={product.price} />
              <Availability product={product} />
            </div>
            <p className="buy__desc">{product.description}</p>

            {multi && (
              <div className="buy__finish">
                <span className="slot__finish-label">Acabamento: {finishLabel(finish)}</span>
                <div className="chips" role="radiogroup" aria-label="Acabamento">
                  {finishes.map((f) => (
                    <button key={f} type="button" role="radio" aria-checked={finish === f} className="chip" onClick={() => finishStore[storeKey!].set(f as never)}>
                      {finishLabel(f)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {buyable ? (
              <div className="buy__actions">
                <div className="qty" role="group" aria-label="Quantidade">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Diminuir quantidade">
                    −
                  </button>
                  <span className="mono" aria-live="polite">
                    {qty}
                  </span>
                  <button type="button" onClick={() => setQty((q) => Math.min(shop.maxQty, q + 1))} disabled={qty >= shop.maxQty} aria-label="Aumentar quantidade">
                    +
                  </button>
                </div>
                <button type="button" className="btn btn--primary buy__add" onClick={add}>
                  {product.availability === 'pre-venda' ? 'Reservar na pré-venda' : 'Adicionar à sacola'}
                </button>
                <FavButton id={product.id} name={product.name} className="buy__fav" />
              </div>
            ) : (
              <div className="buy__actions">
                {product.availability === 'drop' ? (
                  <a {...linkProps('/#drops')} className="btn btn--signal buy__add">
                    Entrar na lista do Drop {currentDrop().number}
                  </a>
                ) : (
                  <p className="buy__soldout">Esgotado no momento. Salve nos favoritos para acompanhar.</p>
                )}
                <FavButton id={product.id} name={product.name} className="buy__fav" />
              </div>
            )}

            <div className="buy__help">
              {contact ? (
                <a href={contact.href} className="link-line" target="_blank" rel="noopener noreferrer">
                  Tirar dúvidas pelo {contact.label}
                </a>
              ) : (
                <p className="note">Atendimento: configure e-mail ou WhatsApp em src/config/site.ts para ativar este botão.</p>
              )}
              <p className="note">Preço e especificações demonstrativos.</p>
            </div>

            <h2 className="specs__title">Especificações</h2>
            <dl className="specs">
              {product.specs.map((s) => (
                <div key={s.key} className="specs__row">
                  <dt>{s.label}</dt>
                  <dd className="mono">{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {related.length > 0 && (
          <section className="related" aria-labelledby="related-title">
            <h2 id="related-title" className="featured__title">
              Combina com
            </h2>
            <div className="grid grid--4">
              {related.map((p) => (
                <ProductTile key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
