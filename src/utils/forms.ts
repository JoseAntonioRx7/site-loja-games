/**
 * Envio honesto: valida no navegador e, se não houver endpoint configurado em src/config/site.ts,
 * avisa que nada foi enviado. Com endpoint, faz POST JSON.
 */
export type SendResult = 'sent' | 'unconfigured' | 'error'

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

export async function sendForm(endpoint: string, data: Record<string, unknown>): Promise<SendResult> {
  if (!endpoint) return 'unconfigured'
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return res.ok ? 'sent' : 'error'
  } catch {
    return 'error'
  }
}
