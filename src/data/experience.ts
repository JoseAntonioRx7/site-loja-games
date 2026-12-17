/**
 * Roteiro da experiência 3D: três produtos, quatro capítulos cada, e a composição final.
 * Os textos ficam aqui; os enquadramentos e movimentos ficam em animations/timelines/experienceTimeline.ts.
 * Hotspots com `spec` leem o valor do catálogo (data/products.ts), não de texto fixo.
 */

export type StageProduct = 'keyboard' | 'headset' | 'chair' | 'final'
export type ChapterKind = 'reveal' | 'details' | 'mechanism' | 'specs' | 'final'

export interface Hotspot {
  /** Âncora registrada pelo componente 3D (`kb:switches`, `hs:driver`, `ch:headrest`…). */
  anchor: string
  label: string
  text?: string
  /** Chave da especificação no catálogo: o valor vem de data/products.ts. */
  spec?: string
}

export interface ExperienceChapter {
  id: string
  product: StageProduct
  kind: ChapterKind
  /** Rótulo curto no trilho de capítulos. */
  title: string
  heading: string
  /** Linha de apoio em inglês do conceito (opcional). */
  sub?: string
  text: string
  align: 'left' | 'right'
  hotspots?: Hotspot[]
  /** Texto da versão estática (sem 3D), quando `text` cita uma interação. */
  staticText?: string
  /** Arrastar gira o produto neste capítulo. */
  free?: boolean
  /** Mostra o seletor de acabamento do produto. */
  finish?: boolean
}

export interface ProductGroup {
  key: Exclude<StageProduct, 'final'>
  num: string
  label: string
  productId: string
}

export const PRODUCT_GROUPS: ProductGroup[] = [
  { key: 'keyboard', num: '01', label: 'Teclado', productId: 'mg-k1' },
  { key: 'headset', num: '02', label: 'Headset', productId: 'mg-h1' },
  { key: 'chair', num: '03', label: 'Cadeira', productId: 'mg-c1' },
]

export const experienceHero = {
  concept: 'Exclusive by design. Engineered for performance.',
  scroll: 'Role para desmontar',
  drag: 'Arraste para girar · passe o cursor nas teclas',
}

export const CHAPTERS: ExperienceChapter[] = [
  // ───────── 01 TECLADO ─────────
  {
    id: 'kb-reveal',
    product: 'keyboard',
    kind: 'reveal',
    title: 'Reveal',
    heading: 'Precision in every movement.',
    sub: 'Built for those who demand more.',
    text: 'Teclado MG K1. Formato 75%, gabinete em alumínio e montagem em gaxetas. Gire a peça, passe o cursor pelas teclas ou digite no seu próprio teclado.',
    staticText: 'Teclado MG K1. Formato 75%, gabinete em alumínio, montagem em gaxetas e botão rotativo programável.',
    align: 'left',
    free: true,
    finish: true,
  },
  {
    id: 'kb-details',
    product: 'keyboard',
    kind: 'details',
    title: 'Detalhes',
    heading: 'Cada tecla tem um perfil.',
    text: 'As keycaps mudam de altura e inclinação a cada fileira. Esc e WASD sobem para mostrar o que fica embaixo: o switch e a haste em âmbar.',
    align: 'left',
    hotspots: [
      { anchor: 'kb:switch-detail', label: 'Switch', spec: 'switch', text: 'Linear, lubrificado de fábrica. A haste âmbar desce sem ponto de clique.' },
      { anchor: 'kb:esc', label: 'Keycaps', spec: 'keycaps', text: 'Legendas em double-shot: a cor atravessa a peça e não apaga com o uso.' },
      { anchor: 'kb:knob', label: 'Botão', spec: 'knob', text: 'Alumínio recartilhado. Controla volume ou alterna camadas.' },
    ],
  },
  {
    id: 'kb-mechanism',
    product: 'keyboard',
    kind: 'mechanism',
    title: 'Mecanismo',
    heading: 'Oito camadas, uma montagem.',
    text: 'Role para desmontar e volte para montar. Da keycap ao parafuso, cada camada tem uma função no som e na sensação da digitação.',
    staticText: 'Keycaps, switches, plate, gaxetas, PCB, espumas e gabinete: da keycap ao parafuso, cada camada tem uma função no som e na sensação da digitação.',
    align: 'right',
    hotspots: [
      { anchor: 'kb:keycaps', label: 'Keycaps', text: 'PBT de 1,5 mm, perfil esculpido.' },
      { anchor: 'kb:switches', label: 'Switches', text: 'Encaixe hot-swap: saem com um extrator, sem solda.' },
      { anchor: 'kb:plate', label: 'Plate', text: 'Alumínio de 1,5 mm que segura os switches.' },
      { anchor: 'kb:gaskets', label: 'Gaxetas', spec: 'mount', text: 'Silicone entre plate e gabinete: absorve o impacto de cada tecla.' },
      { anchor: 'kb:pcb', label: 'PCB', spec: 'hotswap', text: 'Soquetes para switches de 3 e 5 pinos.' },
      { anchor: 'kb:case-foam', label: 'Espumas', text: 'Duas camadas que tiram o eco do gabinete.' },
      { anchor: 'kb:case', label: 'Gabinete', spec: 'case', text: 'Usinado em bloco único de alumínio.' },
    ],
  },
  {
    id: 'kb-specs',
    product: 'keyboard',
    kind: 'specs',
    title: 'Especificações',
    heading: 'Os números do K1.',
    text: 'Dados demonstrativos do catálogo. Troque o acabamento e gire para ver de outro ângulo.',
    staticText: 'Dados demonstrativos do catálogo: formato 75%, switch linear de 45 gf e resposta de 8.000 Hz com fio.',
    align: 'left',
    free: true,
    finish: true,
    hotspots: [
      { anchor: 'kb:case', label: 'Formato', spec: 'layout' },
      { anchor: 'kb:switch-detail', label: 'Switch', spec: 'switch' },
      { anchor: 'kb:knob', label: 'Conexão', spec: 'connection' },
      { anchor: 'kb:pcb', label: 'Resposta', spec: 'polling' },
    ],
  },
  // ───────── 02 HEADSET ─────────
  {
    id: 'hs-reveal',
    product: 'headset',
    kind: 'reveal',
    title: 'Reveal',
    heading: 'Sound defines the experience.',
    sub: 'Precision in every frequency.',
    text: 'Headset MG H1. Arco em aço, conchas ovais giratórias, almofadas de espuma viscoelástica e microfone removível.',
    align: 'right',
    free: true,
    finish: true,
  },
  {
    id: 'hs-details',
    product: 'headset',
    kind: 'details',
    title: 'Detalhes',
    heading: 'Feito para horas de uso.',
    text: 'A suspensão divide o peso no alto da cabeça. As almofadas são inclinadas para acompanhar o formato da orelha.',
    align: 'left',
    hotspots: [
      { anchor: 'hs:pad', label: 'Almofadas', spec: 'pads', text: 'Espuma viscoelástica com revestimento que não aquece.' },
      { anchor: 'hs:suspension', label: 'Suspensão', text: 'Faixa acolchoada independente do arco de aço.' },
      { anchor: 'hs:mic', label: 'Microfone', spec: 'mic', text: 'Haste flexível; o anel âmbar indica o mudo.' },
      { anchor: 'hs:shell', label: 'Concha', text: 'Placa externa em metal, gira para apoiar no ombro.' },
    ],
  },
  {
    id: 'hs-mechanism',
    product: 'headset',
    kind: 'mechanism',
    title: 'Mecanismo',
    heading: 'O que fica dentro da concha.',
    text: 'Cada concha se abre ao longo do eixo do ouvido: tela acústica, driver, defletor e carcaça. O arco sobe e o microfone se solta.',
    align: 'right',
    hotspots: [
      { anchor: 'hs:driver', label: 'Driver', spec: 'driver', text: 'Diafragma dinâmico com ímã de neodímio.' },
      { anchor: 'hs:grille', label: 'Tela acústica', text: 'Tecido que protege o driver sem abafar o som.' },
      { anchor: 'hs:baffle', label: 'Defletor', text: 'Separa a câmara frontal da traseira.' },
      { anchor: 'hs:yoke', label: 'Garfo', text: 'Articulação em metal das conchas.' },
      { anchor: 'hs:frame', label: 'Arco', text: 'Aço com ajuste de altura nos dois lados.' },
    ],
  },
  {
    id: 'hs-specs',
    product: 'headset',
    kind: 'specs',
    title: 'Especificações',
    heading: 'Os números do H1.',
    text: 'Dados demonstrativos do catálogo.',
    align: 'left',
    free: true,
    finish: true,
    hotspots: [
      { anchor: 'hs:driver', label: 'Resposta', spec: 'frequency' },
      { anchor: 'hs:shell', label: 'Impedância', spec: 'impedance' },
      { anchor: 'hs:frame', label: 'Bateria', spec: 'battery' },
      { anchor: 'hs:mic', label: 'Conexão', spec: 'connection' },
    ],
  },
  // ───────── 03 CADEIRA ─────────
  {
    id: 'ch-reveal',
    product: 'chair',
    kind: 'reveal',
    title: 'Reveal',
    heading: 'Built around your performance.',
    sub: 'Comfort engineered for every session.',
    text: 'Cadeira MG C1. Encosto alto, assento com laterais firmes e braços ajustáveis, aqui com uma figura sentada para mostrar a escala.',
    align: 'left',
    free: true,
    finish: true,
  },
  {
    id: 'ch-details',
    product: 'chair',
    kind: 'details',
    title: 'Detalhes',
    heading: 'Apoio onde o corpo pede.',
    text: 'A figura sai de cena e o encosto aparece por inteiro: almofadas removíveis na cabeça e na lombar, tecido respirável no centro e costura âmbar nas bordas.',
    align: 'right',
    hotspots: [
      { anchor: 'ch:headrest', label: 'Apoio de cabeça', spec: 'headrest' },
      { anchor: 'ch:lumbar', label: 'Lombar', spec: 'lumbar' },
      { anchor: 'ch:fabric', label: 'Revestimento', spec: 'upholstery' },
      { anchor: 'ch:armrest', label: 'Braços', spec: 'arms' },
    ],
  },
  {
    id: 'ch-structure',
    product: 'chair',
    kind: 'mechanism',
    title: 'Estrutura',
    heading: 'Da base ao encosto.',
    text: 'A cadeira se separa em partes: base de alumínio, rodízios, pistão, mecanismo, assento e encosto. Role para trás e ela se monta de novo.',
    staticText: 'Base de alumínio, rodízios, pistão, mecanismo, assento e encosto: a estrutura da C1 em seis partes.',
    align: 'left',
    hotspots: [
      { anchor: 'ch:base', label: 'Base', spec: 'base' },
      { anchor: 'ch:casters', label: 'Rodízios', spec: 'casters' },
      { anchor: 'ch:gaslift', label: 'Pistão', spec: 'lift' },
      { anchor: 'ch:mechanism', label: 'Mecanismo', text: 'Trava de inclinação e alavanca de altura.' },
      { anchor: 'ch:seat', label: 'Assento', text: 'Espuma moldada com laterais mais firmes.' },
    ],
  },
  {
    id: 'ch-ergonomics',
    product: 'chair',
    kind: 'specs',
    title: 'Ergonomia',
    heading: 'Três ajustes, medidos.',
    text: 'Os movimentos mostrados são os ajustes que a C1 tem: encosto reclinável, altura do assento e braços com altura e profundidade.',
    align: 'right',
    hotspots: [
      { anchor: 'ch:recline', label: 'Reclinação', spec: 'recline' },
      { anchor: 'ch:gaslift', label: 'Altura', spec: 'lift' },
      { anchor: 'ch:armrest', label: 'Braços', spec: 'arms' },
    ],
  },
  // ───────── FINAL ─────────
  {
    id: 'final',
    product: 'final',
    kind: 'final',
    title: 'Setup',
    heading: 'The complete experience.',
    text: 'Teclado, headset e cadeira pensados como um só setup. Veja a coleção ou monte o seu.',
    align: 'left',
  },
]

/** Índice do primeiro capítulo de cada produto (para o trilho). */
export const groupStart = (key: StageProduct) => CHAPTERS.findIndex((c) => c.product === key)
