import { useEffect, useRef, useState } from 'react'
import { useMessages } from '../i18n'
import { useServiceStore } from '../state/serviceStore'
import { useProgressStore } from '../state/progressStore'
import { useViewStore } from '../state/viewStore'
import { formatTime } from './labels'
import styles from './NewOrderDialog.module.css'
import { ORDERS, orderNumber, useOrdersDialog } from './orders'

/**
 * Elegir la próxima orden. Es modal porque descarta el servicio en curso.
 * Provisional: el onboarding de la fase 6 lo envuelve.
 */
export function NewOrderDialog() {
  const m = useMessages()
  const o = m.service.orders
  const open = useOrdersDialog((s) => s.open)
  const hide = useOrdersDialog((s) => s.hide)
  const current = useServiceStore((s) => s.scenarioId)
  const restart = useServiceStore((s) => s.restart)
  const records = useProgressStore((s) => s.records)
  const [choice, setChoice] = useState(current)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const start = () => {
    const view = useViewStore.getState()
    view.select(null)
    view.setMode('assembled')
    restart(choice)
    hide()
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="ordenes-titulo"
      onClose={hide}
      onCancel={hide}
    >
      <form
        method="dialog"
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          start()
        }}
      >
        <h2 id="ordenes-titulo">{o.title}</h2>
        <p className={styles.intro}>{o.intro}</p>
        <fieldset className={styles.orders}>
          <legend className="visually-hidden">{o.title}</legend>
          {ORDERS.map((s) => (
            <label key={s.id} className={styles.order}>
              <input
                type="radio"
                name="orden"
                value={s.id}
                checked={choice === s.id}
                onChange={() => setChoice(s.id)}
              />
              <span className={styles.number}>{orderNumber(s.id)}</span>
              <span className={styles.symptom}>
                {m.service.symptoms[s.symptom] ?? s.symptom}
                {records[s.id] && (
                  <span className={styles.best}>
                    {o.best(records[s.id]?.bestScore ?? 0, formatTime(records[s.id]?.bestTimeMs ?? 0))}
                  </span>
                )}
              </span>
              <span className={styles.kind}>{s.mode === 'preventive' ? o.preventive : o.corrective}</span>
            </label>
          ))}
        </fieldset>
        <p className={styles.warning}>{o.warning}</p>
        <div className={styles.buttons}>
          <button type="button" className={styles.secondary} onClick={hide}>
            {o.cancel}
          </button>
          <button type="submit" className={styles.primary}>
            {o.start}
          </button>
        </div>
      </form>
    </dialog>
  )
}
