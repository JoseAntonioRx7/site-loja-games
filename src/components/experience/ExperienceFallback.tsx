import { CHAPTERS, PRODUCT_GROUPS, experienceHero } from '../../data/experience'
import { Img } from '../ui/Img'

const POSTERS: Record<string, string> = {
  keyboard: '/posters/keyboard.webp',
  headset: '/posters/headset.webp',
  chair: '/posters/chair.webp',
  final: '/posters/final.webp',
}

/**
 * Versão sem WebGL ou com movimento reduzido: o mesmo roteiro em quadros estáticos
 * (imagens geradas a partir das próprias cenas 3D).
 */
export function ExperienceFallback({ reason }: { reason: 'no-webgl' | 'reduced-motion' | 'error' }) {
  const groups = [...PRODUCT_GROUPS.map((g) => g.key), 'final'] as const
  return (
    <section id="experiencia" className="xpf" aria-label="Apresentação dos produtos" data-reason={reason}>
      {groups.map((key, gi) => {
        const chapters = CHAPTERS.filter((c) => c.product === key)
        const first = chapters[0]
        const Heading = gi === 0 ? 'h1' : 'h2'
        return (
          <article key={key} className={`xpf__block ${gi % 2 ? 'is-reverse' : ''}`}>
            <div className="xpf__media">
              <Img src={POSTERS[key]} alt="" width={1600} height={1000} />
            </div>
            <div className="xpf__copy">
              {gi === 0 && <p className="xp__concept">{experienceHero.concept}</p>}
              <Heading className={`xp__heading ${gi === 0 ? 'xp__heading--hero' : ''}`}>{first.heading}</Heading>
              {first.sub && <p className="xp__sub">{first.sub}</p>}
              {chapters.map((c) => (
                <p key={c.id} className="xp__text">
                  {c.staticText ?? c.text}
                </p>
              ))}
            </div>
          </article>
        )
      })}
    </section>
  )
}
