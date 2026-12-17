import { useId, useState, type FormEvent } from 'react'
import { isEmail, sendForm, type SendResult } from '../../utils/forms'

interface Props {
  endpoint: string
  /** Campo extra enviado junto (ex.: id do drop). */
  extra?: Record<string, string>
  submitLabel: string
  consentLabel: string
  sentMessage: string
  /** Nome do endpoint em site.ts, citado no aviso quando não estiver configurado. */
  endpointName: string
}

/** E-mail + consentimento. Valida ao enviar e avisa com clareza quando não há endpoint configurado. */
export function EmailForm({ endpoint, extra, submitLabel, consentLabel, sentMessage, endpointName }: Props) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; consent?: string }>({})
  const [state, setState] = useState<'idle' | 'sending' | SendResult>('idle')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!isEmail(email)) next.email = 'Digite um e-mail completo, como nome@exemplo.com.'
    if (!consent) next.consent = 'Marque a caixa para autorizar o contato.'
    setErrors(next)
    if (Object.keys(next).length) {
      document.getElementById(next.email ? `${id}-email` : `${id}-consent`)?.focus()
      return
    }
    setState('sending')
    setState(await sendForm(endpoint, { email: email.trim(), ...extra }))
  }

  if (state === 'sent') {
    return (
      <p className="form-status form-status--ok" role="status">
        {sentMessage}
      </p>
    )
  }

  return (
    <form className="eform" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor={`${id}-email`}>E-mail</label>
        <div className="eform__row">
          <input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? `${id}-email-err` : undefined}
            placeholder="nome@exemplo.com"
          />
          <button type="submit" className="btn btn--primary" disabled={state === 'sending'}>
            {state === 'sending' ? 'Enviando…' : submitLabel}
          </button>
        </div>
        {errors.email && (
          <p id={`${id}-email-err`} className="field__error">
            {errors.email}
          </p>
        )}
      </div>
      <div className="check">
        <input
          id={`${id}-consent`}
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          aria-invalid={!!errors.consent}
          aria-describedby={errors.consent ? `${id}-consent-err` : undefined}
        />
        <label htmlFor={`${id}-consent`}>{consentLabel}</label>
      </div>
      {errors.consent && (
        <p id={`${id}-consent-err`} className="field__error">
          {errors.consent}
        </p>
      )}
      {state === 'unconfigured' && (
        <p className="form-status form-status--warn" role="status">
          Dados válidos, mas nada foi enviado: este site modelo ainda não tem destino para o formulário. Configure
          <code> endpoints.{endpointName}</code> em <code>src/config/site.ts</code>.
        </p>
      )}
      {state === 'error' && (
        <p className="form-status form-status--error" role="alert">
          Não foi possível enviar agora. Verifique a conexão e tente de novo.
        </p>
      )}
    </form>
  )
}
