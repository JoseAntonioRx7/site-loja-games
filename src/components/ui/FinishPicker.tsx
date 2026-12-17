import { CHAIR_FINISHES, HEADSET_FINISHES, KEYBOARD_FINISHES } from '../../data/finishes'
import { finishStore, useFinish, type FinishProduct } from '../../state/finish'

const OPTIONS = { keyboard: KEYBOARD_FINISHES, headset: HEADSET_FINISHES, chair: CHAIR_FINISHES }
const NAMES = { keyboard: 'do teclado', headset: 'do headset', chair: 'da cadeira' }

/** Seletor de acabamento (rádio acessível). A troca aparece em tempo real no 3D. */
export function FinishPicker({ product, tabbable = true, compact = false }: { product: FinishProduct; tabbable?: boolean; compact?: boolean }) {
  const current = useFinish(product)
  const options = OPTIONS[product]
  const label = options.find((o) => o.id === current)?.label
  return (
    <fieldset className={`finish ${compact ? 'finish--compact' : ''}`}>
      <legend className="finish__legend">
        Acabamento {NAMES[product]}: <span className="finish__current">{label}</span>
      </legend>
      <div className="finish__options">
        {options.map((o) => (
          <label key={o.id} className="finish__option" title={o.label}>
            <input
              type="radio"
              name={`finish-${product}`}
              value={o.id}
              checked={current === o.id}
              tabIndex={tabbable ? 0 : -1}
              onChange={() => finishStore[product].set(o.id as never)}
            />
            <span className="finish__swatch" style={{ background: o.swatch }} aria-hidden="true" />
            <span className="sr-only">{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
