import { useState } from 'react'
import { CATEGORIES, PRODUCTS, productById } from '../../data/products'
import { linkProps } from '../../router'
import { Img } from '../ui/Img'
import { Reveal } from '../ui/Reveal'
import { ProductTile } from '../shop/ProductTile'

/** Peça que representa cada categoria na prévia. */
const LEAD: Record<string, string> = {
  teclados: 'mg-k1',
  headsets: 'mg-h1',
  cadeiras: 'mg-c1',
  mouses: 'mg-m1',
  acessorios: 'mg-pad-xl',
}
const FEATURED = ['mg-k1', 'mg-h1', 'mg-c1', 'mg-m1']

export function Collection() {
  const [active, setActive] = useState(0)
  const lead = productById(LEAD[CATEGORIES[active].id])!
  return (
    <section id="colecao" className="home-sec collection" aria-labelledby="collection-title">
      <div className="container">
        <header className="sec-head">
          <h2 id="collection-title" className="display display--lg">
            The collection.
          </h2>
          <p className="lead">Cinco categorias, um mesmo padrão de acabamento. Navegue à vontade: a loja é aberta, só os drops têm lote.</p>
        </header>

        <div className="collection__index">
          <ol className="collection__list">
            {CATEGORIES.map((c, i) => {
              const count = PRODUCTS.filter((p) => p.category === c.id).length
              return (
                <li key={c.id}>
                  <a
                    {...linkProps(`/loja/${c.id}`)}
                    className={`collection__row ${i === active ? 'is-active' : ''}`}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                  >
                    <span className="collection__name">{c.label}</span>
                    <span className="collection__blurb">{c.blurb}</span>
                    <span className="collection__count mono">
                      {String(count).padStart(2, '0')} {count === 1 ? 'peça' : 'peças'}
                    </span>
                    <span className="collection__thumb" aria-hidden="true">
                      <Img src={productById(LEAD[c.id])!.images[0]} alt="" width={800} height={1000} />
                    </span>
                  </a>
                </li>
              )
            })}
          </ol>
          <figure className="collection__preview" aria-hidden="true">
            <Img key={lead.id} src={lead.images[0]} alt="" width={800} height={1000} className="collection__preview-img" />
            <figcaption className="mono">
              {lead.name} · {lead.tagline}
            </figcaption>
          </figure>
        </div>

        <div className="featured">
          <div className="featured__head">
            <h3 className="featured__title">Em destaque</h3>
            <a {...linkProps('/loja')} className="link-line">
              Ver a loja completa
            </a>
          </div>
          <div className="grid grid--4">
            {FEATURED.map((id, i) => (
              <Reveal key={id} delay={i * 80}>
                <ProductTile product={productById(id)!} />
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
