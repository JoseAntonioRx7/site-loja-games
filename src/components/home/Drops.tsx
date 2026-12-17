import { useState } from 'react'
import { currentDrop } from '../../data/drops'
import { productById } from '../../data/products'
import { site } from '../../config/site'
import { linkProps } from '../../router'
import { Countdown } from '../ui/Countdown'
import { EmailForm } from '../ui/EmailForm'
import { Img } from '../ui/Img'
import { Price } from '../shop/ProductTile'

export function Drops() {
  const drop = currentDrop()
  const [open, setOpen] = useState(() => !!drop.opensAt && new Date(drop.opensAt).getTime() <= Date.now())
  const items = drop.products.map((id) => productById(id)!).filter(Boolean)
  return (
    <section id="drops" className="home-sec drops" aria-labelledby="drops-title">
      <div className="container drops__grid">
        <figure className="drops__media">
          <Img src={items[0].images[0]} alt={`${items[0].name}, gabinete em âmbar anodizado`} width={800} height={1000} />
          <figcaption className="drops__lot mono">
            Lote de {drop.units} unidades · numeradas
          </figcaption>
        </figure>
        <div className="drops__body">
          <p className="drops__kicker mono">
            Drop {drop.number} · {drop.name}
          </p>
          <h2 id="drops-title" className="display display--lg">
            Exclusive drops.
          </h2>
          <p className="lead">{drop.description}</p>

          {drop.opensAt && !open && <Countdown to={drop.opensAt} onDone={() => setOpen(true)} />}
          {drop.opensAt && open && <p className="drops__open">O drop está aberto enquanto houver unidades no lote.</p>}

          <ul className="drops__items">
            {items.map((p) => (
              <li key={p.id}>
                <a {...linkProps(`/produto/${p.slug}`)}>{p.name}</a>
                <span className="drops__tag">{p.tagline}</span>
                <Price value={p.price} />
              </li>
            ))}
          </ul>

          <div className="drops__form">
            <h3 className="drops__form-title">Entrar na lista do drop</h3>
            <EmailForm
              endpoint={site.endpoints.waitlist}
              endpointName="waitlist"
              extra={{ drop: drop.id }}
              submitLabel="Entrar na lista"
              consentLabel="Quero receber o aviso de abertura deste drop por e-mail."
              sentMessage="Pronto: você está na lista. O aviso chega antes da abertura."
            />
          </div>
          <p className="note">Data, lote e preços demonstrativos, definidos em src/data/drops.ts.</p>
        </div>
      </div>
    </section>
  )
}
