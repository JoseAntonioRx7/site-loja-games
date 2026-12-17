import { site } from '../../config/site'
import { CATEGORIES } from '../../data/products'
import { linkProps } from '../../router'
import { Wordmark } from './Header'

export function Footer() {
  const year = new Date().getFullYear()
  const contact: { email: string; whatsapp: string } = site.contact
  const channels: { label: string; href: string }[] = []
  if (contact.email) channels.push({ label: contact.email, href: `mailto:${contact.email}` })
  if (contact.whatsapp) channels.push({ label: 'WhatsApp', href: `https://wa.me/${contact.whatsapp}` })
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Wordmark />
          <p className="footer__concept">{site.concept}</p>
        </div>
        <nav aria-label="Navegação">
          <h2 className="footer__title">Navegação</h2>
          <ul>
            <li>
              <a {...linkProps('/#experiencia')}>Experiência 3D</a>
            </li>
            <li>
              <a {...linkProps('/#drops')}>Drops</a>
            </li>
            <li>
              <a {...linkProps('/#setup')}>Monte seu setup</a>
            </li>
            <li>
              <a {...linkProps('/#comunidade')}>Comunidade</a>
            </li>
          </ul>
        </nav>
        <nav aria-label="Produtos">
          <h2 className="footer__title">Produtos</h2>
          <ul>
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <a {...linkProps(`/loja/${c.id}`)}>{c.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Suporte">
          <h2 className="footer__title">Suporte</h2>
          <ul>
            <li>
              <a {...linkProps('/politicas#trocas')}>Trocas e devoluções</a>
            </li>
            <li>
              <a {...linkProps('/politicas#garantia')}>Garantia</a>
            </li>
            <li>
              <a {...linkProps('/politicas#entrega')}>Entrega</a>
            </li>
            <li>
              <a {...linkProps('/politicas#privacidade')}>Privacidade</a>
            </li>
          </ul>
        </nav>
        <div>
          <h2 className="footer__title">Contato</h2>
          <ul>
            {channels.length > 0 ? (
              channels.map((c) => (
                <li key={c.href}>
                  <a href={c.href}>{c.label}</a>
                </li>
              ))
            ) : (
              <li className="footer__muted">Canais de atendimento: configure em src/config/site.ts</li>
            )}
            <li className="footer__muted">{site.contact.hours}</li>
          </ul>
          <ul className="footer__social" aria-label="Redes sociais">
            {site.social.map((s) => (
              <li key={s.label}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="container footer__legal">
        <p>{site.disclaimer}</p>
        <p>
          © {year} {site.brand} (marca fictícia) · <a {...linkProps('/politicas')}>Políticas</a>
        </p>
        <p>Desenvolvido por {site.developer}.</p>
      </div>
    </footer>
  )
}
