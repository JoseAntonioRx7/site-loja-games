import { site } from '../config/site'

/** Link para o canal de atendimento configurado (WhatsApp tem prioridade). null quando nenhum foi configurado. */
export function contactHref(message: string): { href: string; label: string } | null {
  const { whatsapp, email } = site.contact as { whatsapp: string; email: string }
  if (whatsapp) return { href: `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`, label: 'WhatsApp' }
  if (email) return { href: `mailto:${email}?subject=${encodeURIComponent(`Atendimento ${site.brand}`)}&body=${encodeURIComponent(message)}`, label: 'e-mail' }
  return null
}
