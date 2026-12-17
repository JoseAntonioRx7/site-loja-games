import { shop, useFavorites } from '../../state/shop'
import { IconHeart } from '../layout/Icons'

export function FavButton({ id, name, className = '' }: { id: string; name: string; className?: string }) {
  const favs = useFavorites()
  const on = favs.includes(id)
  return (
    <button
      type="button"
      className={`fav ${on ? 'is-on' : ''} ${className}`}
      aria-pressed={on}
      aria-label={on ? `Remover ${name} dos favoritos` : `Salvar ${name} nos favoritos`}
      onClick={() => shop.toggleFav(id)}
    >
      <IconHeart filled={on} />
    </button>
  )
}
