import { Reveal } from '../ui/Reveal'

const PRINCIPLES = [
  {
    title: 'Exclusivo no lote, aberto na loja.',
    text: 'Edições especiais saem em drops com lote fechado e numerado. O catálogo principal fica sempre à vista, sem cadastro para navegar ou comprar.',
  },
  {
    title: 'Especificação é dado, não adjetivo.',
    text: 'Cada peça mostra medidas, materiais e limites. Se um número não foi medido, ele não aparece na página.',
  },
  {
    title: 'Movimento que o produto tem.',
    text: 'As animações mostram só o que a peça faz: a cadeira reclina, sobe e ajusta os braços; o teclado e o headset desmontam como são montados.',
  },
]

export function Philosophy() {
  return (
    <section id="filosofia" className="home-sec philosophy" aria-labelledby="philosophy-title">
      <div className="container">
        <h2 id="philosophy-title" className="sr-only">
          The philosophy
        </h2>
        <p className="philosophy__statement display" aria-hidden="true">
          Exclusive by design.
          <br />
          Engineered for performance.
        </p>
        <div className="philosophy__cols">
          {PRINCIPLES.map((p, i) => (
            <Reveal key={p.title} delay={i * 100} className="principle">
              <h3 className="principle__title">{p.title}</h3>
              <p className="principle__text">{p.text}</p>
            </Reveal>
          ))}
        </div>
        <p className="note">Texto de exemplo da marca fictícia. Substitua pela visão da loja.</p>
      </div>
    </section>
  )
}
