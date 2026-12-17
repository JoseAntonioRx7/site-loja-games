import { site } from '../../config/site'
import { EmailForm } from '../ui/EmailForm'

const BENEFITS = [
  ['Aviso antes de cada drop', 'O e-mail chega antes da abertura pública, com data, lote e preço.'],
  ['Fila por ordem de inscrição', 'Na lista de espera, a prioridade segue a ordem em que você entrou.'],
  ['Guias de setup', 'Ajuste de cadeira, troca de switches e cuidados com as almofadas.'],
]

export function Community() {
  return (
    <section id="comunidade" className="home-sec community" aria-labelledby="community-title">
      <div className="container community__grid">
        <div>
          <h2 id="community-title" className="display display--lg">
            Community.
          </h2>
          <p className="lead">Um e-mail por drop e um guia por mês. Cancelamento em um clique, no rodapé de cada envio.</p>
          <div className="community__form">
            <EmailForm
              endpoint={site.endpoints.newsletter}
              endpointName="newsletter"
              submitLabel="Assinar"
              consentLabel="Aceito receber e-mails da Model Gaming e sei que posso cancelar quando quiser."
              sentMessage="Inscrição feita. O próximo envio chega no seu e-mail."
            />
          </div>
        </div>
        <div className="members">
          <h3 className="members__title">O que muda para membros</h3>
          <dl className="members__list">
            {BENEFITS.map(([t, d]) => (
              <div key={t} className="members__item">
                <dt>{t}</dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
          <p className="note">Programa de membros demonstrativo: defina regras e benefícios reais antes de publicar.</p>
        </div>
      </div>
    </section>
  )
}
