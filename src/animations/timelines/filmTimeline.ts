import { gsap } from '../gsap'

/** Estado animado pela timeline e lido a cada frame pela cena 3D. */
export interface FilmState {
  camX: number
  camY: number
  camZ: number
  tgtX: number
  tgtY: number
  tgtZ: number
  fov: number
  rotX: number
  rotY: number
  rotZ: number
  posX: number
  posY: number
  /** Intensidade do ambiente de estúdio (a luz que revela o metal). */
  reveal: number
  /** Rotação do ambiente: faz os reflexos percorrerem o ouro e a pedra. */
  env: number
  /** 0 = estúdio preto, 1 = marfim (transição para a parte editorial). */
  light: number
  /** 0 → 1 na entrada da página (independe do scroll). */
  intro: number
  /** Quanto a interação do usuário (arrastar) ainda vale: 1 no hero, 0 nos capítulos. */
  free: number
}

type Pose = Omit<FilmState, 'intro' | 'free'>

const pose = (
  cam: [number, number, number],
  tgt: [number, number, number],
  rot: [number, number, number],
  pos: [number, number],
  look: { fov?: number; reveal?: number; env?: number; light?: number } = {},
): Pose => ({
  camX: cam[0], camY: cam[1], camZ: cam[2],
  tgtX: tgt[0], tgtY: tgt[1], tgtZ: tgt[2],
  rotX: rot[0], rotY: rot[1], rotZ: rot[2],
  posX: pos[0], posY: pos[1],
  fov: look.fov ?? 26,
  reveal: look.reveal ?? 1,
  env: look.env ?? 0,
  light: look.light ?? 0,
})

/**
 * Quadros-chave: 0 = hero; 1–4 = fim dos capítulos; 5 = fim da transição para o marfim.
 * O anel fica em pé, apoiado no chão; o aro está no plano XY e a pedra no topo (y ≈ 2,64).
 */
export const KEYFRAMES: Record<'desktop' | 'mobile', Pose[]> = {
  desktop: [
    pose([-0.85, 1.55, 9.0], [-0.85, 1.48, 0], [0, -0.78, 0], [0, 0], { reveal: 0.85, env: 0 }),
    // 01 Reveal — a luz percorre o metal, o anel gira e abre espaço para o texto à esquerda
    pose([0.2, 1.75, 8.2], [-0.95, 1.45, 0], [0, 0.42, 0], [0, 0], { reveal: 1, env: 1.15 }),
    // 02 Details — macro na pedra e nas garras (texto à direita)
    pose([0.55, 3.55, 2.15], [0.42, 2.58, 0], [0.12, -0.35, 0], [0, 0], { fov: 24, reveal: 1.05, env: 1.9 }),
    // 03 Craft — órbita parcial: perfil dos ombros em catedral e da galeria
    pose([-6.0, 3.0, 4.6], [1.3, 1.5, 0], [0, -0.4, 0], [0, 0], { fov: 25, reveal: 1, env: 2.7 }),
    // 04 Signature — composição completa, luz mais alta
    pose([0, 1.3, 10.2], [0, 0.95, 0], [0, -0.6, 0], [0, 0], { reveal: 1.2, env: 3.5 }),
    // Transição — o estúdio clareia até o marfim
    pose([0, 1.4, 11.4], [0, 0.85, 0], [0, -0.3, 0], [0, 0], { reveal: 1.1, env: 4.1, light: 1 }),
  ],
  mobile: [
    pose([0, 1.7, 14.6], [0, 0.72, 0], [0, -0.78, 0], [0, 0], { reveal: 0.85, env: 0 }),
    pose([0, 1.7, 13.2], [0, 0.62, 0], [0, 0.42, 0], [0, 0], { reveal: 1, env: 1.15 }),
    pose([0.35, 3.45, 3.0], [0.1, 2.42, 0], [0.12, -0.35, 0], [0, 0], { fov: 26, reveal: 1.05, env: 1.9 }),
    pose([-7.6, 2.6, 6.3], [0.1, 0.9, 0], [0, -0.4, 0], [0, 0], { fov: 26, env: 2.7 }),
    pose([0, 1.7, 14.2], [0, 0.6, 0], [0, -0.6, 0], [0, 0], { reveal: 1.2, env: 3.5 }),
    pose([0, 1.7, 14.8], [0, 0.55, 0], [0, -0.3, 0], [0, 0], { reveal: 1.1, env: 4.1, light: 1 }),
  ],
}

/** Duração relativa: hero (respiro), 4 capítulos e a transição para o marfim. */
export const HERO_HOLD = 0.5
export const CHAPTER_DURATIONS = [1.4, 1.7, 1.7, 1.4]
export const TRANSITION = 1.3
export const CHAPTER_STARTS = CHAPTER_DURATIONS.reduce<number[]>((acc, _d, i) => {
  acc.push(i === 0 ? HERO_HOLD : acc[i - 1] + CHAPTER_DURATIONS[i - 1])
  return acc
}, [])
export const TRANSITION_START = CHAPTER_STARTS[3] + CHAPTER_DURATIONS[3]
export const FILM_LENGTH = TRANSITION_START + TRANSITION

export const createFilmState = (layout: 'desktop' | 'mobile'): FilmState => ({
  ...KEYFRAMES[layout][0],
  intro: 0,
  free: 1,
})

/**
 * Monta a timeline (pausada; o ScrollTrigger a controla): câmera e anel entre quadros-chave,
 * textos dos capítulos e a passagem do escuro ao claro.
 */
export function buildFilmTimeline(opts: { state: FilmState; layout: 'desktop' | 'mobile'; hero: Element; panels: Element[]; outro: Element | null }) {
  const { state, layout, hero, panels, outro } = opts
  const frames = KEYFRAMES[layout]
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
  const S = CHAPTER_STARTS
  const D = CHAPTER_DURATIONS

  // O hero sai; a interação livre devolve o controle ao roteiro
  tl.to(hero, { autoAlpha: 0, y: -24, duration: 0.45, ease: 'power1.in' }, HERO_HOLD * 0.6)
  tl.to(state, { free: 0, duration: 0.6, ease: 'power1.inOut' }, HERO_HOLD * 0.5)

  for (let i = 1; i <= 4; i++) tl.to(state, { ...frames[i], duration: D[i - 1] }, S[i - 1])
  tl.to(state, { ...frames[5], duration: TRANSITION, ease: 'power1.inOut' }, TRANSITION_START)

  panels.forEach((panel, i) => {
    const at = S[i]
    const d = D[i]
    tl.fromTo(panel, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: d * 0.22, ease: 'power2.out' }, at + d * 0.34)
    tl.to(panel, { autoAlpha: 0, y: -16, duration: d * 0.16, ease: 'power1.in' }, at + d * 0.9)
  })
  if (outro) tl.fromTo(outro, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: TRANSITION * 0.3, ease: 'power2.out' }, TRANSITION_START + TRANSITION * 0.55)

  tl.to({}, { duration: 0.3 })
  return tl
}
