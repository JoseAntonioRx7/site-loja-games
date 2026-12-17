import { useEffect } from 'react'
import '../styles/shop.css'

const SECTIONS = [
  {
    id: 'trocas',
    title: 'Trocas e devoluções',
    body: [
      'Arrependimento: até 7 dias corridos após o recebimento, com o produto na embalagem original.',
      'Defeito: análise técnica em até 30 dias; aprovado o defeito, troca ou reparo sem custo.',
      'Peças de drop seguem as mesmas regras; a troca é feita por outra unidade do lote, se houver.',
    ],
  },
  {
    id: 'garantia',
    title: 'Garantia',
    body: ['Garantia legal de 90 dias somada à garantia da loja, definida por produto.', 'Desgaste natural de almofadas, keycaps e rodízios não é defeito.'],
  },
  {
    id: 'entrega',
    title: 'Entrega',
    body: ['Prazo e frete calculados pelo atendimento no fechamento do pedido.', 'Cadeiras seguem desmontadas, com instruções e ferramentas.'],
  },
  {
    id: 'privacidade',
    title: 'Privacidade',
    body: [
      'Sacola e favoritos ficam guardados apenas neste navegador.',
      'Formulários de e-mail só enviam dados quando a loja configura um destino; até lá, nada sai do navegador.',
      'Não usamos cookies de publicidade neste site modelo.',
    ],
  },
]

export default function PoliciesPage() {
  useEffect(() => {
    document.title = 'Políticas · Model Gaming'
    const id = window.location.hash.slice(1)
    if (id) window.setTimeout(() => document.getElementById(id)?.scrollIntoView(), 60)
  }, [])
  return (
    <div className="page policies">
      <div className="container policies__grid">
        <header className="page-head">
          <h1 className="display display--lg">Políticas</h1>
          <p className="lead">Texto de exemplo. Revise com a loja antes de publicar: prazos e regras reais dependem de cada operação.</p>
          <nav aria-label="Seções" className="policies__nav">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="link-line">
                {s.title}
              </a>
            ))}
          </nav>
        </header>
        <div className="policies__body">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="policy" aria-labelledby={`${s.id}-t`}>
              <h2 id={`${s.id}-t`} className="policy__title">
                {s.title}
              </h2>
              <ul>
                {s.body.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
