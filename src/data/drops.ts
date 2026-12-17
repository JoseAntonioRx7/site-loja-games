/**
 * Drops demonstrativos. A contagem regressiva só aparece para drops com data configurada aqui;
 * datas, lotes e produtos são ILUSTRATIVOS. Depois da data, o drop aparece como aberto.
 */
export interface Drop {
  id: string
  number: string
  name: string
  /** Data e hora de abertura (ISO 8601 com fuso). Vazio = sem data anunciada, sem contagem. */
  opensAt: string
  description: string
  /** ids de data/products.ts */
  products: string[]
  /** Tamanho do lote (demonstrativo). */
  units: number
}

export const DROPS: Drop[] = [
  {
    id: 'drop-01',
    number: '01',
    name: 'Signal',
    opensAt: '2027-02-20T20:00:00-03:00',
    description:
      'Teclado K1 e mouse M1 em âmbar anodizado, com numeração no lote. Quem entra na lista recebe o aviso antes da abertura.',
    products: ['mg-k1-signal', 'mg-m1-signal'],
    units: 300,
  },
]

export const currentDrop = () => DROPS[0]
