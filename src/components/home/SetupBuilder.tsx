import { useId, useState } from 'react'
import { AVAILABILITY_LABEL, PRODUCTS, productById, type CategoryId, type Product } from '../../data/products'
import { finishLabel } from '../../data/finishes'
import { finishStore, useFinish } from '../../state/finish'
import { shop } from '../../state/shop'
import { toast } from '../../state/toast'
import { linkProps } from '../../router'
import { Img } from '../ui/Img'
import { Price } from '../shop/ProductTile'
import { site } from '../../config/site'
import { formatPrice } from '../../data/products'

type Slot = { id: CategoryId; label: string; finish?: 'keyboard' | 'headset' | 'chair' }
const SLOTS: Slot[] = [
  { id: 'teclados', label: 'Teclado', finish: 'keyboard' },
  { id: 'headsets', label: 'Headset', finish: 'headset' },
  { id: 'cadeiras', label: 'Cadeira', finish: 'chair' },
  { id: 'mouses', label: 'Mouse' },
]
const buyable = (p: Product) => p.availability === 'disponivel' || p.availability === 'pre-venda'

/**
 * Monte seu setup: uma peça por categoria (ou "já tenho") e acessórios à parte. O acabamento escolhido na
 * experiência 3D vem junto. O total é a soma dos preços demonstrativos; nada é cobrado aqui.
 */
export function SetupBuilder() {
  const uid = useId()
  const [pick, setPick] = useState<Record<string, string | null>>({ teclados: 'mg-k1', headsets: 'mg-h1', cadeiras: 'mg-c1', mouses: 'mg-m1' })
  const [extras, setExtras] = useState<string[]>(['mg-pad-xl'])
  const finishes = { keyboard: useFinish('keyboard'), headset: useFinish('headset'), chair: useFinish('chair') }
  const accessories = PRODUCTS.filter((p) => p.category === 'acessorios')

  const chosen = [...SLOTS.map((s) => pick[s.id]), ...extras].filter(Boolean).map((id) => productById(id!)!)
  const total = chosen.reduce((n, p) => n + p.price, 0)
  const finishOf = (p: Product) => {
    const slot = SLOTS.find((s) => s.id === p.category)
    return slot?.finish && p.finishes?.includes(finishes[slot.finish]) ? finishes[slot.finish] : p.finishes?.[0]
  }

  const addAll = () => {
    chosen.forEach((p) => shop.add(p.id, finishOf(p)))
    toast(`${chosen.length} ${chosen.length === 1 ? 'peça adicionada' : 'peças adicionadas'} à sacola`)
  }

  return (
    <section id="setup" className="home-sec setup" aria-labelledby="setup-title">
      <div className="container">
        <header className="sec-head">
          <h2 id="setup-title" className="display display--lg">
            Build your setup.
          </h2>
          <p className="lead">Escolha uma peça por categoria. O acabamento que você testou na experiência 3D já vem selecionado.</p>
        </header>

        <div className="setup__grid">
          <div className="setup__slots">
            {SLOTS.map((slot) => {
              const options = PRODUCTS.filter((p) => p.category === slot.id)
              return (
                <fieldset key={slot.id} className="slot">
                  <legend className="slot__legend">{slot.label}</legend>
                  <div className="slot__options">
                    {options.map((p) => {
                      const ok = buyable(p)
                      return (
                        <label key={p.id} className={`opt ${ok ? '' : 'is-off'}`}>
                          <input
                            type="radio"
                            name={`${uid}-${slot.id}`}
                            checked={pick[slot.id] === p.id}
                            disabled={!ok}
                            onChange={() => setPick((s) => ({ ...s, [slot.id]: p.id }))}
                          />
                          <span className="opt__img" aria-hidden="true">
                            <Img src={p.images[0]} alt="" width={800} height={1000} />
                          </span>
                          <span className="opt__text">
                            <span className="opt__name">{p.name}</span>
                            <span className="opt__meta">{ok ? <Price value={p.price} /> : AVAILABILITY_LABEL[p.availability]}</span>
                          </span>
                        </label>
                      )
                    })}
                    <label className="opt opt--none">
                      <input type="radio" name={`${uid}-${slot.id}`} checked={pick[slot.id] === null} onChange={() => setPick((s) => ({ ...s, [slot.id]: null }))} />
                      <span className="opt__text">
                        <span className="opt__name">Já tenho</span>
                        <span className="opt__meta">Fica fora do setup</span>
                      </span>
                    </label>
                  </div>
                  {slot.finish && pick[slot.id] && productById(pick[slot.id]!)?.finishes && productById(pick[slot.id]!)!.finishes!.length > 1 && (
                    <div className="slot__finish">
                      <span className="slot__finish-label">Acabamento</span>
                      <div className="chips" role="radiogroup" aria-label={`Acabamento: ${slot.label}`}>
                        {productById(pick[slot.id]!)!.finishes!.map((f) => (
                          <button
                            key={f}
                            type="button"
                            role="radio"
                            aria-checked={finishes[slot.finish!] === f}
                            className="chip"
                            onClick={() => finishStore[slot.finish!].set(f as never)}
                          >
                            {finishLabel(f)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </fieldset>
              )
            })}
            <fieldset className="slot">
              <legend className="slot__legend">Acessórios</legend>
              <div className="slot__options">
                {accessories.map((p) => {
                  const ok = buyable(p)
                  return (
                    <label key={p.id} className={`opt ${ok ? '' : 'is-off'}`}>
                      <input
                        type="checkbox"
                        checked={extras.includes(p.id)}
                        disabled={!ok}
                        onChange={(e) => setExtras((x) => (e.target.checked ? [...x, p.id] : x.filter((i) => i !== p.id)))}
                      />
                      <span className="opt__img" aria-hidden="true">
                        <Img src={p.images[0]} alt="" width={800} height={1000} />
                      </span>
                      <span className="opt__text">
                        <span className="opt__name">{p.name}</span>
                        <span className="opt__meta">{ok ? <Price value={p.price} /> : AVAILABILITY_LABEL[p.availability]}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          </div>

          <aside className="summary" aria-labelledby={`${uid}-sum`}>
            <h3 id={`${uid}-sum`} className="summary__title">
              Seu setup
            </h3>
            {chosen.length === 0 ? (
              <p className="summary__empty">Nenhuma peça escolhida. Marque ao menos uma ao lado.</p>
            ) : (
              <ul className="summary__list">
                {chosen.map((p) => (
                  <li key={p.id}>
                    <span>
                      {p.name}
                      {finishOf(p) && <span className="summary__finish"> · {finishLabel(finishOf(p))}</span>}
                    </span>
                    <Price value={p.price} />
                  </li>
                ))}
              </ul>
            )}
            <p className="summary__total">
              <span>Total</span>
              <span className="mono" aria-live="polite">
                {site.showPrices ? formatPrice(total) : 'Consulte'}
              </span>
            </p>
            <button type="button" className="btn btn--primary summary__cta" onClick={addAll} disabled={chosen.length === 0}>
              Adicionar o setup à sacola
            </button>
            <a {...linkProps('/sacola')} className="link-line summary__bag">
              Ver a sacola
            </a>
            <p className="note">Preços demonstrativos. A sacola termina num contato com o atendimento, sem pagamento online.</p>
          </aside>
        </div>
      </div>
    </section>
  )
}
