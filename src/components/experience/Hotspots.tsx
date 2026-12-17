import { useEffect, useRef, useState } from 'react'
import { anchorScreen } from '../../three/core/anchors'
import { specOf } from '../../data/products'
import type { Hotspot } from '../../data/experience'

interface Props {
  /** Chave do capítulo (troca reinicia a seleção). */
  chapterId: string
  hotspots: Hotspot[]
  productId: string
  /** Capítulo de especificações: rótulo + valor sempre visíveis. */
  specs: boolean
  visible: boolean
}

/**
 * Hotspots presos às peças 3D. A posição vem de `anchorScreen` (projetado pela cena a cada frame)
 * e é aplicada por transform num laço de animação: nenhum re-render do React por frame.
 */
export function Hotspots({ chapterId, hotspots, productId, specs, visible }: Props) {
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [hovered, setHovered] = useState<number | null>(null)

  useEffect(() => {
    setSelected(null)
    setHovered(null)
  }, [chapterId])

  useEffect(() => {
    let raf = 0
    const tick = () => {
      const w = window.innerWidth
      hotspots.forEach((h, i) => {
        const el = refs.current[i]
        if (!el) return
        const s = anchorScreen.get(h.anchor)
        const show = visible && !!s?.visible
        el.classList.toggle('is-shown', show)
        if (s) {
          el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`
          el.classList.toggle('is-flip', s.x > w * (w < 768 ? 0.5 : 0.7))
        }
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [hotspots, visible])

  return (
    <div className={`hotspots ${specs ? 'hotspots--specs' : ''} ${hotspots.length > 5 ? 'hotspots--dense' : ''}`} aria-hidden={!visible}>
      {hotspots.map((h, i) => {
        const spec = h.spec ? specOf(productId, h.spec) : undefined
        const open = selected === i || hovered === i
        const num = String(i + 1).padStart(2, '0')
        return (
          <div
            key={`${chapterId}-${h.anchor}-${i}`}
            ref={(el) => {
              refs.current[i] = el
            }}
            className={`hotspot ${open ? 'is-open' : ''} ${selected === i ? 'is-selected' : ''}`}
            style={{ transitionDelay: `${i * 60}ms` }}
          >
            <button
              type="button"
              className="hotspot__dot"
              aria-expanded={open}
              tabIndex={visible ? 0 : -1}
              onClick={() => setSelected((s) => (s === i ? null : i))}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered((v) => (v === i ? null : v))}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered((v) => (v === i ? null : v))}
            >
              <span className="sr-only">
                {h.label}
                {spec ? `: ${spec.value}` : ''}
              </span>
            </button>
            <div className="hotspot__tag" aria-hidden="true">
              <span className="hotspot__num">{num}</span>
              <span className="hotspot__label">{h.label}</span>
              {specs && spec && <span className="hotspot__value">{spec.value}</span>}
            </div>
            {!specs && (h.text || spec) && (
              <div className="hotspot__card" role="note">
                {spec && <p className="hotspot__spec">{spec.value}</p>}
                {h.text && <p className="hotspot__text">{h.text}</p>}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
