import { useMessages } from '../i18n'
import { useServiceStore } from '../state/serviceStore'
import styles from './StepList.module.css'

/** Checklist del servicio: hechos, el actual con su indicación, y pendientes. */
export function StepList() {
  const m = useMessages()
  const steps = useServiceStore((s) => s.sim.scenario.steps)
  const done = useServiceStore((s) => s.sim.session.stepsDone)
  const current = steps.find((step) => !done.includes(step.id))?.id

  return (
    <ol className={styles.list}>
      {steps.map((step, index) => {
        const text = m.service.steps.list[step.id]
        const state = done.includes(step.id) ? 'done' : step.id === current ? 'current' : 'pending'
        return (
          <li
            key={step.id}
            className={styles.step}
            data-state={state}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className={styles.marker} aria-hidden="true">
              {state === 'done' ? (
                <svg viewBox="0 0 16 16" width="14" height="14">
                  <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              ) : (
                index + 1
              )}
            </span>
            <span className={styles.text}>
              <span className={styles.title}>
                {text?.title ?? step.id}
                {state !== 'pending' && (
                  <span className="visually-hidden">
                    {` (${state === 'done' ? m.service.steps.done : m.service.steps.current})`}
                  </span>
                )}
              </span>
              {state === 'current' && text && <span className={styles.hint}>{text.hint}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
