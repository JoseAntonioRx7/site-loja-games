import { useEffect } from 'react'
import { linkProps } from '../router'
import '../styles/shop.css'

export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Página não encontrada · Model Gaming'
  }, [])
  return (
    <div className="page notfound">
      <div className="container">
        <p className="mono notfound__code">404</p>
        <h1 className="display display--lg">Esta página não existe.</h1>
        <p className="lead">O endereço pode ter mudado ou a peça saiu do catálogo.</p>
        <div className="empty__actions">
          <a {...linkProps('/')} className="btn btn--primary">
            Voltar ao início
          </a>
          <a {...linkProps('/loja')} className="btn btn--ghost">
            Ver a loja
          </a>
        </div>
      </div>
    </div>
  )
}
