import { useEffect, useState } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')

/** Contagem regressiva até `to` (ISO). Atualiza a cada segundo; anuncia só o estado final. */
export function Countdown({ to, onDone }: { to: string; onDone?: () => void }) {
  const target = new Date(to).getTime()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const left = Math.max(0, target - now)
  useEffect(() => {
    if (left === 0) onDone?.()
  }, [left, onDone])
  const d = Math.floor(left / 86_400_000)
  const h = Math.floor((left / 3_600_000) % 24)
  const m = Math.floor((left / 60_000) % 60)
  const s = Math.floor((left / 1000) % 60)
  const date = new Date(to).toLocaleString('pt-BR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' })
  return (
    <div className="countdown">
      <p className="sr-only">Abre em {date}.</p>
      <ol className="countdown__units" aria-hidden="true">
        {[
          [d, 'dias'],
          [h, 'horas'],
          [m, 'min'],
          [s, 'seg'],
        ].map(([v, l]) => (
          <li key={l}>
            <span className="countdown__value">{pad(v as number)}</span>
            <span className="countdown__label">{l}</span>
          </li>
        ))}
      </ol>
      <p className="countdown__date mono">{date}</p>
    </div>
  )
}
