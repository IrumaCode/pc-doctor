import { useState } from 'react'
import { CAUSES, EVIDENCE, type CauseId, type EvidenceId } from '../engine'
import { useMessages } from '../i18n'
import { useServiceStore } from '../state/serviceStore'
import styles from './DiagnosisPanel.module.css'
import { targetName } from './labels'
import { diagnoseAction } from './offers'

const isEvidence = (e: string): e is EvidenceId => (EVIDENCE as readonly string[]).includes(e)
const isCause = (c: string): c is CauseId => (CAUSES as readonly string[]).includes(c)

/** Pruebas reunidas y causa a declarar. Solo en reparaciones. */
export function DiagnosisPanel() {
  const m = useMessages()
  const d = m.service.diagnosis
  const evidence = useServiceStore((s) => s.sim.session.evidence)
  const diagnosis = useServiceStore((s) => s.sim.session.diagnosis)
  const dispatch = useServiceStore((s) => s.dispatch)
  const [cause, setCause] = useState<CauseId | null>(null)

  const describe = (e: string) => {
    if (isEvidence(e)) return d.evidenceNames[e]
    const part = e.startsWith('inspected:') ? e.slice('inspected:'.length) : e
    return d.inspected(targetName(m, part))
  }

  return (
    <section className={styles.panel} aria-labelledby="diagnostico-titulo">
      <h3 id="diagnostico-titulo">{d.title}</h3>

      <div>
        <h4>{d.evidence}</h4>
        {evidence.length === 0 ? (
          <p className={styles.note}>{d.noEvidence}</p>
        ) : (
          <ul className={styles.evidence}>
            {evidence.map((e) => (
              <li key={e}>{describe(e)}</li>
            ))}
          </ul>
        )}
      </div>

      {diagnosis !== null && isCause(diagnosis) ? (
        <p className={styles.done}>{d.done(d.causes[diagnosis])}</p>
      ) : (
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault()
            if (cause) dispatch(diagnoseAction(cause))
          }}
        >
          <fieldset className={styles.causes}>
            <legend>{d.cause}</legend>
            {CAUSES.map((c) => (
              <label key={c} className={styles.cause}>
                <input
                  type="radio"
                  name="causa"
                  value={c}
                  checked={cause === c}
                  onChange={() => setCause(c)}
                />
                {d.causes[c]}
              </label>
            ))}
          </fieldset>
          <p className={styles.note}>{d.hint}</p>
          <button type="submit" className={styles.submit} disabled={cause === null}>
            {d.submit}
          </button>
        </form>
      )}
    </section>
  )
}
