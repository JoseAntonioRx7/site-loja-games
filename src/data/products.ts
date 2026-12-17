/**
 * Catálogo demonstrativo. Todos os produtos, preços, especificações e disponibilidades são ILUSTRATIVOS
 * (marca fictícia MODEL GAMING). Para usar com produtos reais, substitua este arquivo pelos dados da loja.
 */

export type CategoryId = 'teclados' | 'headsets' | 'cadeiras' | 'mouses' | 'acessorios'
export type Availability = 'disponivel' | 'pre-venda' | 'drop' | 'esgotado'

export interface Spec {
  key: string
  label: string
  value: string
}

export interface Product {
  id: string
  slug: string
  name: string
  category: CategoryId
  /** Frase curta para cartões. */
  tagline: string
  description: string
  /** Imagens em /public (geradas a partir das cenas 3D; ver scripts/capture-posters.mjs). */
  images: string[]
  /** Modelo 3D disponível para o visualizador da página de produto. */
  model?: 'keyboard' | 'headset' | 'chair' | 'mouse'
  specs: Spec[]
  /** Preço demonstrativo em reais. */
  price: number
  availability: Availability
  collection: string
  /** Acabamentos disponíveis (ids de data/finishes.ts quando houver modelo 3D). */
  finishes?: string[]
}

export interface Category {
  id: CategoryId
  label: string
  /** Texto curto da vitrine. */
  blurb: string
}

export const CATEGORIES: Category[] = [
  { id: 'teclados', label: 'Teclados', blurb: 'Mecânicos, montados em gaxetas, com switches trocáveis.' },
  { id: 'headsets', label: 'Headsets', blurb: 'Drivers de 50 mm, microfone removível e três conexões.' },
  { id: 'cadeiras', label: 'Cadeiras', blurb: 'Estrutura em aço, base em alumínio e ajustes medidos.' },
  { id: 'mouses', label: 'Mouses', blurb: 'Leves, simétricos ou ergonômicos, com sensor óptico.' },
  { id: 'acessorios', label: 'Acessórios', blurb: 'Mousepads, cabos, keycaps e suportes do setup.' },
]

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  disponivel: 'Disponível',
  'pre-venda': 'Pré-venda',
  drop: 'Drop exclusivo',
  esgotado: 'Esgotado',
}

export const PRODUCTS: Product[] = [
  {
    id: 'mg-k1',
    slug: 'teclado-mg-k1',
    name: 'MG K1',
    category: 'teclados',
    tagline: 'Teclado 75% em alumínio, montado em gaxetas.',
    description:
      'Formato 75% com 82 teclas e botão rotativo. Plate em alumínio apoiado em gaxetas de silicone, duas camadas de espuma e PCB hot-swap para trocar os switches sem solda.',
    images: ['/products/mg-k1.webp', '/products/mg-k1-2.webp'],
    model: 'keyboard',
    specs: [
      { key: 'layout', label: 'Formato', value: '75% · 82 teclas' },
      { key: 'switch', label: 'Switch', value: 'Linear, 45 gf' },
      { key: 'mount', label: 'Montagem', value: 'Gaxetas de silicone' },
      { key: 'hotswap', label: 'Hot-swap', value: '3 e 5 pinos' },
      { key: 'polling', label: 'Taxa de resposta', value: '8.000 Hz com fio' },
      { key: 'case', label: 'Gabinete', value: 'Alumínio usinado' },
      { key: 'keycaps', label: 'Keycaps', value: 'PBT double-shot' },
      { key: 'connection', label: 'Conexão', value: 'USB-C · 2,4 GHz · Bluetooth' },
      { key: 'knob', label: 'Botão', value: 'Rotativo, programável' },
    ],
    price: 1290,
    availability: 'disponivel',
    collection: 'Core',
    finishes: ['obsidian', 'titanium', 'signal'],
  },
  {
    id: 'mg-k1-signal',
    slug: 'teclado-mg-k1-signal',
    name: 'MG K1 Signal',
    category: 'teclados',
    tagline: 'Edição em gabinete âmbar anodizado.',
    description:
      'O mesmo K1, com gabinete anodizado em âmbar e keycaps escuras. Produção em lote fechado: entra na lista do próximo drop.',
    images: ['/products/mg-k1-signal.webp'],
    model: 'keyboard',
    specs: [
      { key: 'layout', label: 'Formato', value: '75% · 82 teclas' },
      { key: 'switch', label: 'Switch', value: 'Linear, 45 gf' },
      { key: 'case', label: 'Gabinete', value: 'Alumínio anodizado âmbar' },
      { key: 'edition', label: 'Edição', value: 'Lote numerado' },
    ],
    price: 1590,
    availability: 'drop',
    collection: 'Drop 01',
    finishes: ['signal'],
  },
  {
    id: 'mg-h1',
    slug: 'headset-mg-h1',
    name: 'MG H1',
    category: 'headsets',
    tagline: 'Headset sem fio, drivers de 50 mm.',
    description:
      'Arco em aço com suspensão acolchoada, conchas ovais giratórias e almofadas de espuma viscoelástica. Microfone cardioide removível com anel de mudo.',
    images: ['/products/mg-h1.webp', '/products/mg-h1-2.webp'],
    model: 'headset',
    specs: [
      { key: 'driver', label: 'Driver', value: '50 mm, dinâmico' },
      { key: 'frequency', label: 'Resposta de frequência', value: '20 Hz – 40 kHz' },
      { key: 'impedance', label: 'Impedância', value: '32 Ω' },
      { key: 'sensitivity', label: 'Sensibilidade', value: '108 dB SPL/mW' },
      { key: 'mic', label: 'Microfone', value: 'Cardioide, removível' },
      { key: 'connection', label: 'Conexão', value: '2,4 GHz · Bluetooth · P2' },
      { key: 'battery', label: 'Bateria', value: 'Até 60 h' },
      { key: 'pads', label: 'Almofadas', value: 'Couro sintético e espuma viscoelástica' },
      { key: 'weight', label: 'Peso', value: '320 g' },
    ],
    price: 990,
    availability: 'disponivel',
    collection: 'Core',
    finishes: ['graphite', 'titanium', 'signal'],
  },
  {
    id: 'mg-c1',
    slug: 'cadeira-mg-c1',
    name: 'MG C1',
    category: 'cadeiras',
    tagline: 'Cadeira com encosto reclinável e braços ajustáveis.',
    description:
      'Estrutura em aço, assento com laterais firmes, encosto alto com almofadas lombar e de cabeça removíveis. Base de cinco hastes em alumínio com rodízios duplos.',
    images: ['/products/mg-c1.webp', '/products/mg-c1-2.webp'],
    model: 'chair',
    specs: [
      { key: 'upholstery', label: 'Revestimento', value: 'Tecido técnico e couro sintético' },
      { key: 'recline', label: 'Reclinação', value: '100° a 125°' },
      { key: 'lift', label: 'Pistão', value: 'Classe 4, curso de 7 cm' },
      { key: 'arms', label: 'Braços', value: 'Ajuste de altura e profundidade' },
      { key: 'lumbar', label: 'Apoio lombar', value: 'Almofada removível' },
      { key: 'headrest', label: 'Apoio de cabeça', value: 'Almofada removível' },
      { key: 'base', label: 'Base', value: 'Alumínio, cinco hastes' },
      { key: 'casters', label: 'Rodízios', value: 'Duplos, 60 mm' },
      { key: 'capacity', label: 'Carga máxima', value: '130 kg' },
    ],
    price: 2490,
    availability: 'pre-venda',
    collection: 'Core',
    finishes: ['graphite', 'stone', 'signal'],
  },
  {
    id: 'mg-m1',
    slug: 'mouse-mg-m1',
    name: 'MG M1',
    category: 'mouses',
    tagline: 'Mouse simétrico de 58 g.',
    description: 'Formato simétrico, sensor óptico, cinco botões e pés em PTFE. Sem fio em 2,4 GHz, com cabo trançado para carregar.',
    images: ['/products/mg-m1.webp'],
    model: 'mouse',
    specs: [
      { key: 'weight', label: 'Peso', value: '58 g' },
      { key: 'sensor', label: 'Sensor', value: 'Óptico, até 26.000 DPI' },
      { key: 'polling', label: 'Taxa de resposta', value: '4.000 Hz sem fio' },
      { key: 'buttons', label: 'Botões', value: '5' },
      { key: 'battery', label: 'Bateria', value: 'Até 80 h' },
    ],
    price: 590,
    availability: 'disponivel',
    collection: 'Core',
  },
  {
    id: 'mg-m1-signal',
    slug: 'mouse-mg-m1-signal',
    name: 'MG M1 Signal',
    category: 'mouses',
    tagline: 'Carcaça âmbar fosca, lote do drop.',
    description: 'O M1 em âmbar fosco com rodinha em alumínio. Disponível somente no drop.',
    images: ['/products/mg-m1-signal.webp'],
    model: 'mouse',
    specs: [
      { key: 'weight', label: 'Peso', value: '60 g' },
      { key: 'sensor', label: 'Sensor', value: 'Óptico, até 26.000 DPI' },
      { key: 'edition', label: 'Edição', value: 'Lote numerado' },
    ],
    price: 690,
    availability: 'drop',
    collection: 'Drop 01',
  },
  {
    id: 'mg-pad-xl',
    slug: 'mousepad-mg-xl',
    name: 'Mousepad XL',
    category: 'acessorios',
    tagline: 'Tecido de controle, 90 × 40 cm.',
    description: 'Superfície de tecido de controle, base de borracha natural e borda costurada rente.',
    images: ['/products/mg-pad-xl.webp'],
    specs: [
      { key: 'size', label: 'Medidas', value: '90 × 40 cm' },
      { key: 'thickness', label: 'Espessura', value: '4 mm' },
      { key: 'surface', label: 'Superfície', value: 'Tecido de controle' },
    ],
    price: 249,
    availability: 'disponivel',
    collection: 'Core',
  },
  {
    id: 'mg-cable',
    slug: 'cabo-espiral-mg',
    name: 'Cabo espiral',
    category: 'acessorios',
    tagline: 'USB-C, com conector aviador.',
    description: 'Cabo USB-C em espiral com conector aviador destacável. Revestimento trançado.',
    images: ['/products/mg-cable.webp'],
    specs: [
      { key: 'length', label: 'Comprimento', value: '1,5 m esticado' },
      { key: 'connector', label: 'Conectores', value: 'USB-C · aviador · USB-A' },
    ],
    price: 189,
    availability: 'disponivel',
    collection: 'Core',
  },
  {
    id: 'mg-keycaps',
    slug: 'keycaps-mg-obsidian',
    name: 'Keycaps Obsidian',
    category: 'acessorios',
    tagline: 'Jogo PBT double-shot, 140 teclas.',
    description: 'Perfil esculpido por fileira, legendas em double-shot e Esc e Enter em âmbar.',
    images: ['/products/mg-keycaps.webp'],
    specs: [
      { key: 'material', label: 'Material', value: 'PBT double-shot' },
      { key: 'count', label: 'Teclas', value: '140' },
    ],
    price: 329,
    availability: 'pre-venda',
    collection: 'Core',
  },
  {
    id: 'mg-stand',
    slug: 'suporte-headset-mg',
    name: 'Suporte de headset',
    category: 'acessorios',
    tagline: 'Alumínio, base com peso.',
    description: 'Suporte em alumínio com apoio acolchoado e base com peso para não tombar.',
    images: ['/products/mg-stand.webp'],
    specs: [
      { key: 'material', label: 'Material', value: 'Alumínio e silicone' },
      { key: 'height', label: 'Altura', value: '27 cm' },
    ],
    price: 219,
    availability: 'esgotado',
    collection: 'Core',
  },
]

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id)
export const productBySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug)
export const specOf = (productId: string, key: string) => productById(productId)?.specs.find((s) => s.key === key)

export const formatPrice = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
