import { AVAILABILITY_LABEL, CATEGORIES, formatPrice, type Product } from '../../data/products'
import { site } from '../../config/site'
import { linkProps } from '../../router'
import { Img } from '../ui/Img'
import { FavButton } from './FavButton'

export function Price({ value, className = '' }: { value: number; className?: string }) {
  return <span className={`price mono ${className}`}>{site.showPrices ? formatPrice(value) : 'Consulte'}</span>
}

export function Availability({ product }: { product: Product }) {
  return <span className={`avail avail--${product.availability}`}>{AVAILABILITY_LABEL[product.availability]}</span>
}

/** Peça do catálogo: imagem 4:5 sobre grafite, nome, frase e preço. O cartão inteiro é o link. */
export function ProductTile({ product, eager = false, headingLevel = 3 }: { product: Product; eager?: boolean; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as const
  const cat = CATEGORIES.find((c) => c.id === product.category)
  return (
    <article className="tile">
      <div className="tile__media">
        <Img src={product.images[0]} alt="" width={800} height={1000} eager={eager} />
        <Availability product={product} />
      </div>
      <div className="tile__body">
        <p className="tile__cat">{cat?.label}</p>
        <H className="tile__name">
          <a {...linkProps(`/produto/${product.slug}`)} className="tile__link">
            {product.name}
          </a>
        </H>
        <p className="tile__tagline">{product.tagline}</p>
        <Price value={product.price} />
      </div>
      <FavButton id={product.id} name={product.name} className="tile__fav" />
    </article>
  )
}
