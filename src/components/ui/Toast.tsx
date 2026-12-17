import { useToast } from '../../state/toast'

export function Toast() {
  const t = useToast()
  return (
    <div className="toast" role="status" aria-live="polite">
      {t && (
        <p key={t.id} className="toast__msg">
          {t.text}
        </p>
      )}
    </div>
  )
}
