import { gsap } from '../gsap'
import { CHAPTERS } from '../../data/experience'

/**
 * Mundo da experiência (cm). Os três produtos ficam lado a lado num mesmo palco; a câmera viaja entre eles,
 * então nada some sem explicação e o scroll para trás refaz o caminho.
 */
export const WORLD = {
  keyboard: [0, 0, 0] as const,
  headset: [110, 24, 0] as const,
  chair: [330, 0, -20] as const,
  /** Origem do headset vestido, relativa à cadeira (topo do cabelo da figura). */
  headOffset: [0, 126, -15.1] as const,
  /** Mesa do setup final, relativa à cadeira (centro, no chão). */
  deskOffset: [0, 0, 69] as const,
  deskTop: 73,
  /** Teclado sobre a mesa, relativo à cadeira. */
  keyboardOnDesk: [0, 73.4, 50] as const,
}

/** Estado animado pela timeline e lido a cada frame pela cena. */
export interface ExpState {
  camX: number
  camY: number
  camZ: number
  tgtX: number
  tgtY: number
  tgtZ: number
  fov: number
  kbRot: number
  kbY: number
  kbExplode: number
  kbLift: number
  /** 0 = no palco; 1 = sobre a mesa do setup. */
  kbDesk: number
  hsRot: number
  hsTilt: number
  hsExplode: number
  /** 0 = suspenso no palco; 1 = na cabeça da figura. */
  hsMount: number
  /** Elevação extra (cm) — tira o headset da cabeça na vista da estrutura. */
  hsLift: number
  chRot: number
  chExplode: number
  chPerson: number
  chRecline: number
  chHeight: number
  chArms: number
  desk: number
  glow: number
  /** 1 = o arraste gira o produto. */
  free: number
  /** Entrada (0→1), independente do scroll. */
  intro: number
}

type Scene = Omit<ExpState, 'camX' | 'camY' | 'camZ' | 'tgtX' | 'tgtY' | 'tgtZ' | 'fov' | 'intro'>

interface Shot {
  subject: readonly [number, number, number]
  /** Azimute (rad): 0 = de frente (+Z); negativo = pela esquerda. */
  az: number
  el: number
  dist: number
  fov?: number
  /** Deslocamento do assunto na tela (−1..1 da meia largura): positivo = assunto à direita. */
  sx: number
  sy?: number
  /** Fator de distância no celular (o assunto fica centralizado, no alto). */
  mk?: number
}

type Layout = 'desktop' | 'mobile'

function camera(shot: Shot, layout: Layout) {
  const mobile = layout === 'mobile'
  const fov = (shot.fov ?? 30) + (mobile ? 6 : 0)
  const dist = shot.dist * (mobile ? shot.mk ?? 1.55 : 1)
  const sx = mobile ? 0 : shot.sx
  const sy = mobile ? 0.36 : shot.sy ?? 0
  const aspect = mobile ? 0.5 : 1.65
  const [x, y, z] = shot.subject
  const ce = Math.cos(shot.el)
  const cam = [x + dist * Math.sin(shot.az) * ce, y + dist * Math.sin(shot.el), z + dist * Math.cos(shot.az) * ce]
  // Base da câmera: direita (r) e cima (u) na tela
  const d = [x - cam[0], y - cam[1], z - cam[2]]
  const dl = Math.hypot(d[0], d[1], d[2])
  const f = d.map((v) => v / dl)
  let r = [-f[2], 0, f[0]]
  const rl = Math.hypot(r[0], r[2])
  r = r.map((v) => v / rl)
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]
  const halfH = dl * Math.tan(((fov * Math.PI) / 180) / 2)
  const halfW = halfH * aspect
  const tgt = [0, 1, 2].map((i) => shot.subject[i] - r[i] * sx * halfW - u[i] * sy * halfH)
  return { camX: cam[0], camY: cam[1], camZ: cam[2], tgtX: tgt[0], tgtY: tgt[1], tgtZ: tgt[2], fov }
}

const KB = WORLD.keyboard
const HS = WORLD.headset
const CH = WORLD.chair
const add = (a: readonly number[], b: readonly number[]) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as const

const BASE: Scene = {
  kbRot: 0.32,
  kbY: 0,
  kbExplode: 0,
  kbLift: 0,
  kbDesk: 0,
  hsRot: -0.35,
  hsTilt: 0.08,
  hsExplode: 0,
  hsMount: 0,
  hsLift: 0,
  chRot: 0,
  chExplode: 0,
  chPerson: 1,
  chRecline: 0,
  chHeight: 0,
  chArms: 0,
  desk: 0,
  glow: 1,
  free: 1,
}

interface Beat {
  shot: Shot
  /** Segundo enquadramento, alcançado no fim do capítulo (órbitas lentas). */
  drift?: Partial<Shot>
  set: Partial<Scene>
}

/** Um quadro por capítulo, na mesma ordem de data/experience.ts. */
const BEATS: Beat[] = [
  // 01 Teclado — reveal (hero)
  { shot: { subject: add(KB, [0, 2, 0]), az: -0.55, el: 0.52, dist: 74, sx: 0.5, sy: 0.04, mk: 1.45 }, drift: { az: -0.38 }, set: { free: 1 } },
  // detalhes: keycaps erguidas, câmera rente às teclas
  { shot: { subject: add(KB, [-9, 3, -1]), az: -0.62, el: 0.55, dist: 36, sx: 0.46, mk: 1.4 }, set: { kbLift: 1, kbRot: 0.32, free: 0 } },
  // mecanismo: vista explodida (o teclado sobe para as camadas de baixo aparecerem)
  { shot: { subject: add(KB, [0, 11, 0]), az: 0.95, el: 0.3, dist: 86, sx: -0.44, sy: 0.08, mk: 1.4 }, drift: { az: 0.75 }, set: { kbLift: 0, kbExplode: 1, kbY: 6, kbRot: 0.2, free: 0 } },
  // especificações
  { shot: { subject: add(KB, [0, 2, 0]), az: 0.42, el: 0.9, dist: 84, sx: 0.44, sy: 0.1, mk: 1.4 }, set: { kbExplode: 0, kbY: 0, kbRot: 0.1, free: 1 } },
  // 02 Headset — reveal (órbita)
  { shot: { subject: HS, az: -0.55, el: 0.12, dist: 96, sx: -0.42, sy: 0.04 }, drift: { az: 0.1 }, set: { hsRot: -0.35, free: 1 } },
  // detalhes: almofada e microfone
  { shot: { subject: add(HS, [4, -4, 2]), az: 0.78, el: 0.1, dist: 52, sx: 0.44, mk: 1.5 }, set: { hsRot: -0.1, free: 0 } },
  // mecanismo
  { shot: { subject: add(HS, [0, 2, 0]), az: 0.06, el: 0.14, dist: 128, sx: -0.4, sy: 0.02, mk: 1.45 }, drift: { az: 0.22 }, set: { hsExplode: 1, hsRot: 0, hsTilt: 0, free: 0 } },
  // especificações
  { shot: { subject: HS, az: 0.62, el: 0.2, dist: 84, sx: 0.44, sy: 0.04 }, set: { hsExplode: 0, hsRot: -0.2, hsTilt: 0.08, free: 1 } },
  // 03 Cadeira — reveal: o headset voa até a cabeça da figura
  { shot: { subject: add(CH, [0, 70, 0]), az: -0.55, el: 0.06, dist: 420, fov: 28, sx: 0.44, sy: 0.07, mk: 1.3 }, drift: { az: -0.38 }, set: { hsMount: 1, hsRot: 0, hsTilt: 0, free: 1 } },
  // detalhes: a figura se dissolve e o headset sobe; o encosto aparece por inteiro
  { shot: { subject: add(CH, [0, 88, -12]), az: 0.55, el: 0.12, dist: 250, fov: 28, sx: -0.44, sy: 0.04, mk: 1.4 }, set: { chPerson: 0, hsLift: 80, free: 0 } },
  // estrutura: a figura se dissolve, o headset sai, a cadeira se abre
  { shot: { subject: add(CH, [0, 58, 0]), az: -0.62, el: 0.16, dist: 500, fov: 28, sx: 0.44, sy: 0.1, mk: 1.25 }, drift: { az: -0.42 }, set: { chExplode: 1, free: 0 } },
  // ergonomia: ajustes demonstrados (ver demos abaixo)
  { shot: { subject: add(CH, [0, 72, -12]), az: 1.15, el: 0.08, dist: 410, fov: 28, sx: -0.44, sy: 0.08, mk: 1.3 }, set: { chExplode: 0, free: 0 } },
  // Final: a mesa sobe, o teclado pousa, a figura volta com o headset
  {
    shot: { subject: add(CH, [0, 70, 34]), az: 0.42, el: 0.3, dist: 430, fov: 28, sx: 0.42, sy: 0.06, mk: 1.3 },
    drift: { az: 0.3 },
    set: { chPerson: 1, hsLift: 0, desk: 1, kbDesk: 1, kbRot: Math.PI, chRecline: 0, chHeight: 0, chArms: 0, free: 0, glow: 1.3 },
  },
]

if (BEATS.length !== CHAPTERS.length) console.warn('experienceTimeline: BEATS e CHAPTERS fora de sincronia')

/** Duração relativa de cada capítulo (o primeiro é o hero). */
export const DURATIONS = CHAPTERS.map((c, i) => (i === 0 ? 1.0 : c.kind === 'mechanism' ? 1.9 : c.kind === 'final' ? 1.8 : c.kind === 'reveal' ? 1.7 : 1.45))
export const STARTS = DURATIONS.reduce<number[]>((acc, _d, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + DURATIONS[i - 1])
  return acc
}, [])
export const FILM_LENGTH = STARTS[STARTS.length - 1] + DURATIONS[DURATIONS.length - 1]

/** Momento (unidades da timeline) em que o capítulo i está assentado — usado pelo trilho. */
export const chapterRestTime = (i: number) =>
  i === 0 ? 0 : STARTS[i] + DURATIONS[i] * (CHAPTERS[i].product !== CHAPTERS[i - 1].product ? 0.82 : 0.7)

export function sceneAt(i: number): Scene {
  return BEATS.slice(0, i + 1).reduce<Scene>((acc, b) => ({ ...acc, ...b.set }), { ...BASE })
}

export const createExpState = (layout: Layout): ExpState => ({ ...sceneAt(0), ...camera(BEATS[0].shot, layout), intro: 0 })

/** Índice do capítulo ativo para um tempo t da timeline. */
export function chapterAt(t: number) {
  let idx = 0
  for (let i = 1; i < STARTS.length; i++) if (t >= STARTS[i] + DURATIONS[i] * 0.28) idx = i
  return idx
}

/**
 * Timeline pausada (o ScrollTrigger a controla). Para cada capítulo: câmera e estado da cena
 * até o quadro do capítulo, órbita lenta opcional, entrada e saída do texto.
 */
export function buildExperienceTimeline(opts: { state: ExpState; layout: Layout; panels: Element[] }) {
  const { state, layout, panels } = opts
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } })

  BEATS.forEach((beat, i) => {
    const at = STARTS[i]
    const d = DURATIONS[i]
    const productChange = i > 0 && CHAPTERS[i].product !== CHAPTERS[i - 1].product
    const move = productChange ? d * 0.68 : d * 0.52
    if (i > 0) {
      tl.to(state, { ...camera(beat.shot, layout), duration: move }, at)
      const { free, ...rest } = beat.set
      if (Object.keys(rest).length) tl.to(state, { ...rest, duration: move * 0.92, ease: 'power2.inOut' }, at + move * 0.06)
      if (free !== undefined) tl.to(state, { free, duration: d * 0.2, ease: 'none' }, at + (free ? move * 0.8 : 0))
    }
    if (beat.drift) {
      const start = i === 0 ? 0.1 : at + move
      tl.to(state, { ...camera({ ...beat.shot, ...beat.drift }, layout), duration: at + d - start, ease: 'sine.inOut' }, start)
    }
  })

  // Ergonomia: os três ajustes, um de cada vez, depois de a câmera assentar
  const ei = CHAPTERS.findIndex((c) => c.id === 'ch-ergonomics')
  if (ei > 0) {
    const at = STARTS[ei]
    const d = DURATIONS[ei]
    tl.to(state, { chRecline: 1, duration: d * 0.16, ease: 'power2.inOut' }, at + d * 0.5)
    tl.to(state, { chHeight: 1, duration: d * 0.12, ease: 'power2.inOut' }, at + d * 0.66)
    tl.to(state, { chArms: 1, duration: d * 0.12, ease: 'power2.inOut' }, at + d * 0.78)
  }

  // Textos: o hero começa visível; os demais entram depois do movimento e saem antes do próximo
  panels.forEach((panel, i) => {
    const at = STARTS[i]
    const d = DURATIONS[i]
    const last = i === panels.length - 1
    if (i === 0) {
      tl.set(panel, { autoAlpha: 1, y: 0 }, 0)
    } else {
      tl.fromTo(panel, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: d * 0.16, ease: 'power2.out', immediateRender: true }, at + d * (CHAPTERS[i].product !== CHAPTERS[i - 1].product ? 0.6 : 0.42))
    }
    if (!last) tl.to(panel, { autoAlpha: 0, y: -18, duration: d * 0.1, ease: 'power1.in' }, at + d * 0.9)
  })

  tl.to({}, { duration: 0.2 })
  return tl
}
