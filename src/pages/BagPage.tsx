import { useEffect } from 'react'
import { productById } from '../data/products'
import { finishLabel } from '../data/finishes'
import { linkProps } from '../router'
import { bagCount, bagTotal, shop, useBag } from '../state/shop'
import { contactHref } from '../utils/contact'
import { Price } from '../components/shop/ProductTile'
import { Img } from '../components/ui/Img'
import { site } from '../config/site'
import { formatPrice } from '../data/products'
import '../styles/shop.css'

export default function BagPage() {
  const bag = useBag()
  useEffect(() => {
    document.title = 'Sacola · Model Gaming'
  }, [])
  const count = bagCount(bag)
  const total = bagTotal(bag)
  const summary = bag
    .map((l) => {
      const p = productById(l.id)!
      return `${l.qty}× ${p.name}${l.finish ? ` (${finishLabel(l.finish)})` : ''}`
    })
    .join('\n')
  const contact = contactHref(`Olá! Quero fechar este pedido:\n${summary}\nTotal de referência: ${formatPrice(total)}`)

  return (
    <div className="page bag">
      <div className="container">
        <header className="page-head">
          <h1 className="display display--lg">Sacola</h1>
          <p className="lead">
            {count ? `${count} ${count === 1 ? 'peça' : 'peças'} separadas.` : 'Sua sacola está vazia.'} Sem pagamento online: o pedido segue para o atendimento da loja.
          </p>
        </header>

        {bag.length === 0 ? (
          <div className="empty">
            <p className="empty__title">Nada por aqui ainda.</p>
            <p>Comece pelo catálogo ou monte um setup completo na página inicial.</p>
            <div className="empty__actions">
              <a {...linkProps('/loja')} className="btn btn--primary">
                Ver a loja
              </a>
              <a {...linkProps('/#setup')} className="btn btn--ghost">
                Montar meu setup
              </a>
            </div>
          </div>
        ) : (
          <div className="bag__grid">
            <ul className="bag__lines">
              {bag.map((l, i) => {
                const p = productById(l.id)!
                return (
                  <li key={`${l.id}-${l.finish}`} className="line">
                    <a {...linkProps(`/produto/${p.slug}`)} className="line__img" tabIndex={-1} aria-hidden="true">
                      <Img src={p.images[0]} alt="" width={800} height={1000} />
                    </a>
                    <div className="line__info">
                      <a {...linkProps(`/produto/${p.slug}`)} className="line__name">
                        {p.name}
                      </a>
                      <p className="line__meta">
                        {p.tagline}
                        {l.finish && ` · ${finishLabel(l.finish)}`}
                      </p>
                      <div className="line__controls">
                        <div className="qty" role="group" aria-label={`Quantidade de ${p.name}`}>
                          <button type="button" onClick={() => shop.setQty(i, l.qty - 1)} disabled={l.qty <= 1} aria-label="Diminuir quantidade">
                            −
                          </button>
                          <span className="mono">{l.qty}</span>
                          <button type="button" onClick={() => shop.setQty(i, l.qty + 1)} disabled={l.qty >= shop.maxQty} aria-label="Aumentar quantidade">
                            +
                          </button>
                        </div>
                        <button type="button" className="line__remove" onClick={() => shop.remove(i)}>
                          Remover
                        </button>
                      </div>
                    </div>
                    <Price value={p.price * l.qty} className="line__price" />
                  </li>
                )
              })}
            </ul>
            <aside className="summary" aria-label="Resumo">
              <p className="summary__total">
                <span>Total de referência</span>
                <span className="mono">{site.showPrices ? formatPrice(total) : 'Consulte'}</span>
              </p>
              <p className="note">Frete, prazo e forma de pagamento são combinados com o atendimento.</p>
              {contact ? (
                <a href={contact.href} className="btn btn--primary summary__cta" target="_blank" rel="noopener noreferrer">
                  Enviar pedido pelo {contact.label}
                </a>
              ) : (
                <>
                  <button type="button" className="btn btn--primary summary__cta" disabled aria-describedby="bag-nochannel">
                    Enviar pedido ao atendimento
                  </button>
                  <p id="bag-nochannel" className="form-status form-status--warn">
                    Nenhum canal de atendimento configurado neste site modelo. Preencha e-mail ou WhatsApp em <code>src/config/site.ts</code>.
                  </p>
                </>
              )}
              <button type="button" className="link-line summary__clear" onClick={() => shop.clear()}>
                Esvaziar a sacola
              </button>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}
