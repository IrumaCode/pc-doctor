import { useEffect, useRef, useState } from 'react'
import { buildReport } from '../engine'
import { useMessages } from '../i18n'
import { useServiceStore } from '../state/serviceStore'
import { orderNumber, useOrderView, useOrdersDialog } from './orders'
import styles from './ServiceOrder.module.css'
import { orderSheet, orderText } from './orderSheet'

/**
 * La orden de servicio en papel químico rosado, como la entrega el taller.
 * Los valores diligenciados van en Courier Prime y lleva el sello al pie.
 */
export function ServiceOrder() {
  const m = useMessages()
  const o = m.service.serviceOrder
  const open = useOrderView((s) => s.open)
  const hide = useOrderView((s) => s.hide)
  const showOrders = useOrdersDialog((s) => s.show)
  const sim = useServiceStore((s) => s.sim)
  const scenarioId = useServiceStore((s) => s.scenarioId)
  const [copied, setCopied] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // Al terminar el servicio la orden aparece sola, como se la entregaría al cliente.
  useEffect(
    () =>
      useServiceStore.subscribe((state, previous) => {
        const ended = previous.sim.session.status === 'active' && state.sim.session.status !== 'active'
        if (ended && state.scenarioId === previous.scenarioId) useOrderView.getState().show()
      }),
    [],
  )

  if (sim.session.status === 'active') {
    return <dialog ref={ref} className={styles.dialog} aria-label={o.heading} onClose={hide} />
  }

  const sheet = orderSheet(m, buildReport(sim), orderNumber(scenarioId))
  const text = orderText(m, sheet)

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: `${m.app.name} · ${o.heading} ${sheet.number}`, text })
        return
      }
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      // Compartir cancelado o sin permiso: no hay nada que hacer.
    }
  }

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby="orden-titulo" onClose={hide} onCancel={hide}>
      <article className={styles.paper}>
        <header className={styles.head}>
          <h2 id="orden-titulo">
            {o.heading} <span className={styles.number}>No. {sheet.number}</span>
          </h2>
          <p className={styles.copy}>
            {m.app.name} · {o.copy}
          </p>
        </header>

        <dl className={styles.fields}>
          {sheet.fields.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>

        <section>
          <h3>{o.work}</h3>
          {sheet.work.length === 0 ? (
            <p className={styles.filled}>{o.noWork}</p>
          ) : (
            <ul className={styles.lines}>
              {sheet.work.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h3>{o.notes}</h3>
          {sheet.notes.length === 0 ? (
            <p className={styles.filled}>{o.noNotes}</p>
          ) : (
            <ul className={styles.lines}>
              {sheet.notes.map((n, i) => (
                <li key={`${n.text}-${i}`}>
                  {n.text} (−{n.points})
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className={styles.foot}>
          <dl className={styles.totals}>
            <div>
              <dt>{o.time}</dt>
              <dd>{sheet.time}</dd>
            </div>
            <div>
              <dt>{o.score}</dt>
              <dd>{sheet.score}</dd>
            </div>
          </dl>
          {sheet.temps.length > 0 && (
            <ul className={styles.temps}>
              {sheet.temps.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          <p className={styles.stamp} data-failed={!sheet.delivered || undefined}>
            {sheet.delivered ? o.delivered : o.failed}
          </p>
        </footer>
      </article>

      <div className={styles.buttons}>
        <button
          type="button"
          className={styles.primary}
          onClick={() => {
            hide()
            showOrders()
          }}
        >
          {o.another}
        </button>
        <button type="button" className={styles.secondary} onClick={share}>
          {o.share}
        </button>
        <button type="button" className={styles.secondary} onClick={() => window.print()}>
          {o.print}
        </button>
        <button type="button" className={styles.close} onClick={hide}>
          {o.close}
        </button>
        <p className={styles.status} role="status">
          {copied ? o.copied : ''}
        </p>
      </div>
    </dialog>
  )
}
