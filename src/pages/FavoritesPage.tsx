import { useEffect } from 'react'
import { productById } from '../data/products'
import { linkProps } from '../router'
import { useFavorites } from '../state/shop'
import { ProductTile } from '../components/shop/ProductTile'
import '../styles/shop.css'

export default function FavoritesPage() {
  const favs = useFavorites()
  useEffect(() => {
    document.title = 'Favoritos · Model Gaming'
  }, [])
  const items = favs.map((id) => productById(id)).filter((p) => !!p)
  return (
    <div className="page favorites">
      <div className="container">
        <header className="page-head">
          <h1 className="display display--lg">Favoritos</h1>
          <p className="lead">Ficam salvos neste navegador, sem cadastro.</p>
        </header>
        {items.length ? (
          <div className="grid grid--4">
            {items.map((p) => (
              <ProductTile key={p.id} product={p} headingLevel={2} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <p className="empty__title">Nenhum favorito salvo.</p>
            <p>Toque no coração de uma peça para guardá-la aqui.</p>
            <a {...linkProps('/loja')} className="btn btn--primary">
              Ver a loja
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
