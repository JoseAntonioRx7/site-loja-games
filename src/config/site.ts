/**
 * Configuração central do website modelo. Para adaptar a uma loja real, comece por aqui,
 * por src/data/products.ts e por src/data/drops.ts. Todos os valores são DEMONSTRATIVOS.
 */
export const site = {
  /** Nome exibido no logotipo (texto, sem marca registrada de terceiros). */
  brand: 'Model Gaming',
  /** Assinatura do conceito. */
  concept: 'Exclusive by design. Engineered for performance.',
  currency: 'BRL',
  /** false troca os preços por "Consulte". */
  showPrices: true,

  contact: {
    /** Canais de atendimento: deixe vazio o que a loja não tiver (o botão some). */
    email: '',
    whatsapp: '',
    hours: 'Seg. a sex., 9h às 18h (exemplo)',
  },

  /**
   * Endpoints que recebem POST JSON. Vazio = o formulário valida os campos e avisa que o envio
   * não está configurado (nenhum dado sai do navegador).
   */
  endpoints: {
    newsletter: '',
    waitlist: '',
    contact: '',
  },

  /** Redes sociais (configuráveis; links genéricos de exemplo). */
  social: [
    { label: 'Instagram', url: 'https://www.instagram.com/' },
    { label: 'YouTube', url: 'https://www.youtube.com/' },
    { label: 'Discord', url: 'https://discord.com/' },
    { label: 'Twitch', url: 'https://www.twitch.tv/' },
  ],

  developer: 'TIentrega',
  disclaimer: 'Website modelo demonstrativo para lojas de equipamentos gamer. Produtos e informações ilustrativos.',
} as const
