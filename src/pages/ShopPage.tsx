import { useEffect, useMemo, useState } from 'react'
import { AVAILABILITY_LABEL, CATEGORIES, PRODUCTS, type Availability } from '../data/products'
import { linkProps, navigate } from '../router'
import { ProductTile } from '../components/shop/ProductTile'
import { IconSearch } from '../components/layout/Icons'
import '../styles/shop.css'

type Sort = 'relevancia' | 'menor' | 'maior' | 'nome'
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function ShopPage({ category }: { category?: string }) {
  const cat = CATEGORIES.find((c) => c.id === category)
  const [query, setQuery] = useState('')
  const [avail, setAvail] = useState<Availability | ''>('')
  const [sort, setSort] = useState<Sort>('relevancia')

  useEffect(() => {
    document.title = `${cat ? cat.label : 'Loja'} · Model Gaming`
  }, [cat])

  const list = useMemo(() => {
    const q = norm(query.trim())
    const out = PRODUCTS.filter(
      (p) =>
        (!cat || p.category === cat.id) &&
        (!avail || p.availability === avail) &&
        (!q || norm(`${p.name} ${p.tagline} ${p.description} ${p.collection}`).includes(q)),
    )
    if (sort === 'menor') out.sort((a, b) => a.price - b.price)
    if (sort === 'maior') out.sort((a, b) => b.price - a.price)
    if (sort === 'nome') out.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    return out
  }, [cat, avail, query, sort])

  const clear = () => {
    setQuery('')
    setAvail('')
    setSort('relevancia')
    if (cat) navigate('/loja')
  }

  return (
    <div className="page shop">
      <div className="container">
        <header className="page-head">
          <p className="crumbs">
            <a {...linkProps('/')}>Início</a> / {cat ? <a {...linkProps('/loja')}>Loja</a> : 'Loja'}
            {cat && ` / ${cat.label}`}
          </p>
          <h1 className="display display--lg">{cat ? cat.label : 'Loja'}</h1>
          <p className="lead">{cat ? cat.blurb : 'Todo o catálogo, com filtros por categoria e disponibilidade.'}</p>
        </header>

        <nav className="cats" aria-label="Categorias">
          <a {...linkProps('/loja')} className="chip" aria-current={!cat ? 'page' : undefined}>
            Tudo
          </a>
          {CATEGORIES.map((c) => (
            <a key={c.id} {...linkProps(`/loja/${c.id}`)} className="chip" aria-current={cat?.id === c.id ? 'page' : undefined}>
              {c.label}
            </a>
          ))}
        </nav>

        <div className="filters" role="search">
          <div className="field field--search">
            <label htmlFor="shop-q" className="sr-only">
              Buscar no catálogo
            </label>
            <IconSearch />
            <input id="shop-q" type="search" placeholder="Buscar por nome, material, coleção…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="field field--inline">
            <label htmlFor="shop-avail">Disponibilidade</label>
            <select id="shop-avail" value={avail} onChange={(e) => setAvail(e.target.value as Availability | '')}>
              <option value="">Todas</option>
              {(Object.keys(AVAILABILITY_LABEL) as Availability[]).map((a) => (
                <option key={a} value={a}>
                  {AVAILABILITY_LABEL[a]}
                </option>
              ))}
            </select>
          </div>
          <div className="field field--inline">
            <label htmlFor="shop-sort">Ordenar</label>
            <select id="shop-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="relevancia">Relevância</option>
              <option value="menor">Menor preço</option>
              <option value="maior">Maior preço</option>
              <option value="nome">Nome</option>
            </select>
          </div>
        </div>

        <p className="results mono" aria-live="polite">
          {list.length} {list.length === 1 ? 'peça' : 'peças'}
        </p>

        {list.length ? (
          <div className="grid grid--4">
            {list.map((p, i) => (
              <ProductTile key={p.id} product={p} eager={i < 4} headingLevel={2} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <p className="empty__title">Nenhuma peça com esses filtros.</p>
            <p>Tente outro termo ou limpe os filtros para ver o catálogo inteiro.</p>
            <button type="button" className="btn btn--ghost" onClick={clear}>
              Limpar filtros
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
