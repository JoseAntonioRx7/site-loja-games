import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '../../animations/gsap'
import { buildExperienceTimeline, chapterAt, chapterRestTime, createExpState, FILM_LENGTH } from '../../animations/timelines/experienceTimeline'
import { scrollToSelector, scrollToY } from '../../animations/smoothScroll'
import { CHAPTERS, PRODUCT_GROUPS, experienceHero } from '../../data/experience'
import { KEYS, KEY_BY_CODE, type KeyDef } from '../../three/keyboard/layout'
import { detectQuality, forceFullMotion, hasWebGL } from '../../utils/device'
import { useInView, useMediaQuery, useReducedMotion } from '../../utils/hooks'
import { finishStore } from '../../state/finish'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { FinishPicker } from '../ui/FinishPicker'
import { Hotspots } from './Hotspots'
import { ExperienceFallback } from './ExperienceFallback'
import type { ExpInput } from '../../three/scenes/ExperienceScene'
import type { KeyboardDriver } from '../../three/keyboard/Keyboard'

const ExperienceScene = lazy(() => import('../../three/scenes/ExperienceScene'))
const PORTRAIT_QUERY = '(max-width: 767px), (max-aspect-ratio: 4/5)'
const FOCUS = { keyboard: 0, headset: 1, chair: 2, final: 2 } as const

/**
 * A experiência: um canvas WebGL persistente, três produtos e a composição final, guiados pelo scroll.
 * O scroll alimenta uma timeline GSAP (ScrollTrigger + scrub) que anima um objeto de estado; a cena 3D
 * lê esse estado a cada frame. Arraste, cursor e o teclado físico do visitante somam-se ao roteiro.
 */
export function Experience() {
  const reduced = useReducedMotion() && !forceFullMotion()
  const [webgl] = useState(() => hasWebGL())
  if (!webgl || reduced) return <ExperienceFallback reason={!webgl ? 'no-webgl' : 'reduced-motion'} />
  return (
    <ErrorBoundary fallback={<ExperienceFallback reason="error" />}>
      <Experience3D />
    </ErrorBoundary>
  )
}

function Experience3D() {
  const isMobile = useMediaQuery(PORTRAIT_QUERY)
  const layout = isMobile ? 'mobile' : 'desktop'
  const [quality] = useState(detectQuality)
  const state = useMemo(() => createExpState(layout), [layout])
  const kbDriver = useMemo<KeyboardDriver>(() => ({ explode: 0, lift: 0, press: new Float32Array(KEYS.length), hover: -1 }), [])
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const panels = useRef<(HTMLDivElement | null)[]>([])
  const progress = useRef<HTMLSpanElement>(null)
  const input = useRef<ExpInput>({ px: 0, py: 0, yaw: 0, dragging: false, focus: 0 })
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(0)
  const [mount, setMount] = useState(0)
  const [dragged, setDragged] = useState(false)
  const [keyLabel, setKeyLabel] = useState<string | null>(null)
  const visible = useInView(section, '200px')
  const chapter = CHAPTERS[active]

  // Carregamento progressivo: o headset entra quando o visitante começa a rolar; a cadeira, a partir do mecanismo do teclado
  useEffect(() => {
    setMount((m) => Math.max(m, active >= 2 ? 2 : active >= 1 ? 1 : 0))
  }, [active])
  useEffect(() => {
    if (!ready) return
    const id = window.setTimeout(() => setMount((m) => Math.max(m, 1)), 2500)
    return () => window.clearTimeout(id)
  }, [ready])

  useEffect(() => {
    input.current.focus = FOCUS[chapter.product]
  }, [chapter.product])

  useLayoutEffect(() => {
    const sec = section.current
    if (!sec) return
    const tl = buildExperienceTimeline({ state, layout, panels: panels.current.filter(Boolean) as Element[] })
    const total = tl.duration()
    const st = ScrollTrigger.create({
      trigger: sec,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      animation: tl,
      onUpdate: (self) => {
        const t = self.progress * total
        const idx = chapterAt(t)
        setActive((prev) => (prev === idx ? prev : idx))
        if (progress.current) progress.current.style.transform = `scaleX(${Math.min(1, t / FILM_LENGTH)})`
      },
    })
    // Gancho de teste: posição de scroll de cada capítulo assentado
    ;(window as unknown as { __xp?: unknown }).__xp = {
      chapterY: (i: number) => st.start + (st.end - st.start) * (chapterRestTime(i) / total),
      count: CHAPTERS.length,
    }
    return () => {
      st.kill()
      tl.kill()
    }
  }, [state, layout])

  // Entrada cinematográfica (independe do scroll)
  useEffect(() => {
    if (!ready) return
    const tw = gsap.to(state, { intro: 1, duration: 2.8, ease: 'power3.out', delay: 0.15 })
    return () => {
      tw.kill()
    }
  }, [ready, state])

  // Ponteiro: luz e paralaxe acompanham o mouse
  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return
    const onMove = (e: PointerEvent) => {
      input.current.px = (e.clientX / window.innerWidth) * 2 - 1
      input.current.py = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  // Teclado físico do visitante aciona as teclas 3D enquanto o teclado está em cena (sem bloquear o scroll)
  const keyboardOnStage = chapter.product === 'keyboard' && visible
  useEffect(() => {
    if (!keyboardOnStage) return
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable]')) return
      const k = KEY_BY_CODE.get(e.code)
      if (!k) return
      kbDriver.press[k.id] = 1
      setKeyLabel(k.legend || k.code)
    }
    const up = (e: KeyboardEvent) => {
      const k = KEY_BY_CODE.get(e.code)
      if (k) kbDriver.press[k.id] = 0
    }
    const blur = () => kbDriver.press.fill(0)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      kbDriver.press.fill(0)
    }
  }, [keyboardOnStage, kbDriver])

  const onKeyHover = useCallback((k: KeyDef | null) => {
    if (k) setKeyLabel(k.legend || k.code)
  }, [])
  const onKeyDown = useCallback((k: KeyDef) => setKeyLabel(k.legend || k.code), [])

  // Arraste para girar o produto em foco. No toque, só o gesto horizontal gira (o vertical rola a página).
  useEffect(() => {
    const el = stage.current
    if (!el) return
    let id = -1
    let sx = 0
    let sy = 0
    let lx = 0
    let mode: 'pending' | 'rotate' | 'none' = 'none'
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('a,button,input,select,textarea,label,fieldset')) return
      if (state.free < 0.5) return
      // Sobre uma tecla, o clique aperta a tecla em vez de girar
      if (input.current.focus === 0 && kbDriver.hover >= 0 && e.pointerType === 'mouse') return
      id = e.pointerId
      sx = lx = e.clientX
      sy = e.clientY
      mode = e.pointerType === 'mouse' ? 'rotate' : 'pending'
      if (mode === 'rotate') {
        el.setPointerCapture(id)
        input.current.dragging = true
        el.classList.add('is-dragging')
      }
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id || mode === 'none') return
      if (mode === 'pending') {
        const dx = Math.abs(e.clientX - sx)
        const dy = Math.abs(e.clientY - sy)
        if (dx + dy < 8) return
        if (dx > dy * 1.2) {
          mode = 'rotate'
          input.current.dragging = true
        } else {
          mode = 'none'
          return
        }
      }
      input.current.yaw += (e.clientX - lx) * (6 / Math.max(window.innerWidth, 600))
      lx = e.clientX
      setDragged(true)
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      id = -1
      mode = 'none'
      input.current.dragging = false
      el.classList.remove('is-dragging')
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [state, kbDriver])

  const goToChapter = (i: number) => {
    const sec = section.current
    const st = ScrollTrigger.getAll().find((s) => s.trigger === sec)
    const tl = st?.animation
    if (!st || !tl) return
    scrollToY(st.start + (st.end - st.start) * (chapterRestTime(i) / tl.duration()))
  }

  const group = PRODUCT_GROUPS.find((g) => g.key === chapter.product)
  const productId = group?.productId ?? ''
  const free = !!chapter.free

  return (
    <section
      ref={section}
      id="experiencia"
      className={`xp ${ready ? 'is-ready' : ''}`}
      style={{ '--xp-length': FILM_LENGTH } as React.CSSProperties}
      aria-label="Experiência 3D: teclado, headset e cadeira"
    >
      <div ref={stage} className={`xp__stage ${free ? 'is-free' : ''}`}>
        <Suspense fallback={null}>
          <ExperienceScene
            state={state}
            quality={quality}
            active={visible}
            mount={mount}
            input={input}
            finishes={{ keyboard: finishStore.keyboard.ref, headset: finishStore.headset.ref, chair: finishStore.chair.ref }}
            kbDriver={kbDriver}
            onReady={() => setReady(true)}
            onKeyHover={onKeyHover}
            onKeyDown={onKeyDown}
          />
        </Suspense>
        {!ready && (
          <div className="xp__loading" role="status">
            <span className="xp__loading-bar" aria-hidden="true" />
            <span>Montando a cena 3D</span>
          </div>
        )}

        <div className="xp__overlay">
          {CHAPTERS.map((c, i) => {
            const g = PRODUCT_GROUPS.find((p) => p.key === c.product)
            const step = CHAPTERS.slice(0, i + 1).filter((x) => x.product === c.product).length
            const Heading = i === 0 ? 'h1' : 'h2'
            return (
              <div
                key={c.id}
                ref={(el) => {
                  panels.current[i] = el
                }}
                className={`xp__panel xp__panel--${c.align} xp__panel--${c.kind} ${i === 0 ? 'is-hero' : ''}`}
                aria-hidden={active !== i}
              >
                <p className="xp__step">
                  {g ? (
                    <>
                      <span className="xp__step-num">
                        {g.num}.{step}
                      </span>
                      {g.label} / {c.title}
                    </>
                  ) : (
                    <span className="xp__step-num">{c.title}</span>
                  )}
                </p>
                {i === 0 && <p className="xp__concept">{experienceHero.concept}</p>}
                <Heading className={`xp__heading ${i === 0 ? 'xp__heading--hero' : ''}`}>{c.heading}</Heading>
                {c.sub && <p className="xp__sub">{c.sub}</p>}
                <p className="xp__text">{c.text}</p>
                {c.finish && c.product !== 'final' && (
                  <div className="xp__controls">
                    <FinishPicker product={c.product} tabbable={active === i} />
                    {c.free && (
                      <p className={`xp__drag ${dragged ? 'is-done' : ''}`} aria-hidden="true">
                        <span className="xp__drag-icon" />
                        {c.product === 'keyboard' ? experienceHero.drag : 'Arraste para girar'}
                      </p>
                    )}
                  </div>
                )}
                {c.kind === 'final' && (
                  <div className="xp__ctas">
                    <button type="button" className="btn btn--primary" tabIndex={active === i ? 0 : -1} onClick={() => scrollToSelector('#colecao')}>
                      Ver a coleção
                    </button>
                    <button type="button" className="btn btn--ghost" tabIndex={active === i ? 0 : -1} onClick={() => scrollToSelector('#setup')}>
                      Montar meu setup
                    </button>
                  </div>
                )}
              </div>
            )
          })}

          {chapter.hotspots && <Hotspots chapterId={chapter.id} hotspots={chapter.hotspots} productId={productId} specs={chapter.kind === 'specs'} visible={ready} />}

          <p className={`xp__keyread ${chapter.product === 'keyboard' && keyLabel && active <= 1 ? '' : 'is-hidden'}`} aria-live="polite">
            <span className="xp__keyread-label">Tecla</span>
            <kbd>{keyLabel}</kbd>
          </p>

          <nav className={`xp__rail ${ready ? '' : 'is-hidden'}`} aria-label="Capítulos da experiência">
            <ol className="xp__groups">
              {PRODUCT_GROUPS.map((g) => {
                const items = CHAPTERS.map((c, i) => ({ c, i })).filter(({ c }) => c.product === g.key)
                const on = chapter.product === g.key
                return (
                  <li key={g.key} className={`xp__group ${on ? 'is-active' : ''}`}>
                    <button type="button" className="xp__group-btn" onClick={() => goToChapter(items[0].i)} aria-current={on ? 'true' : undefined}>
                      <span className="xp__group-num">{g.num}</span>
                      <span className="xp__group-label">{g.label}</span>
                    </button>
                    <ol className="xp__ticks">
                      {items.map(({ c, i }) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            className={`xp__tick ${active === i ? 'is-active' : ''} ${active > i ? 'is-past' : ''}`}
                            onClick={() => goToChapter(i)}
                            aria-current={active === i ? 'step' : undefined}
                            aria-label={`${g.label}: ${c.title}`}
                          />
                        </li>
                      ))}
                    </ol>
                  </li>
                )
              })}
              <li className={`xp__group xp__group--final ${chapter.product === 'final' ? 'is-active' : ''}`}>
                <button type="button" className="xp__group-btn" onClick={() => goToChapter(CHAPTERS.length - 1)} aria-current={chapter.product === 'final' ? 'true' : undefined}>
                  <span className="xp__group-num">04</span>
                  <span className="xp__group-label">Setup</span>
                </button>
                <ol className="xp__ticks">
                  <li>
                    <button type="button" className={`xp__tick ${chapter.product === 'final' ? 'is-active' : ''}`} onClick={() => goToChapter(CHAPTERS.length - 1)} aria-label="Setup completo" />
                  </li>
                </ol>
              </li>
            </ol>
            <span className="xp__progress" aria-hidden="true">
              <span ref={progress} className="xp__progress-fill" />
            </span>
          </nav>

          <div className={`xp__scroll ${active > 0 ? 'is-hidden' : ''}`} aria-hidden="true">
            <span className="xp__scroll-line" />
            <span>{experienceHero.scroll}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
