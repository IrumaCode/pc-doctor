import { buildReport } from '../engine'
import { useMessages } from '../i18n'
import { useServiceStore } from '../state/serviceStore'
import { formatTime, targetName } from './labels'
import styles from './Summary.module.css'

/** Cierre del servicio. La orden de servicio rosada llega en la fase 6. */
export function Summary() {
  const m = useMessages()
  const s = m.service.summary
  const sim = useServiceStore((state) => state.sim)
  const restart = useServiceStore((state) => state.restart)
  const report = buildReport(sim)
  const sensors = Object.keys(report.temps.after ?? report.temps.before ?? {})

  return (
    <div className={styles.summary}>
      <h2>{report.status === 'failed' ? s.failedTitle : s.title}</h2>
      <dl className={styles.figures}>
        <div>
          <dt>{s.score}</dt>
          <dd>{report.score} / 100</dd>
        </div>
        <div>
          <dt>{s.time}</dt>
          <dd>{formatTime(report.elapsedMs)}</dd>
        </div>
      </dl>

      {sensors.length > 0 && (
        <section>
          <h3>{s.temps}</h3>
          <dl className={styles.temps}>
            {sensors.map((id) => (
              <div key={id}>
                <dt>{m.service.readings.sensors[id] ?? id}</dt>
                <dd>
                  {report.temps.before?.[id]?.toFixed(0)} °C {s.before} ·{' '}
                  {report.temps.after?.[id]?.toFixed(0)} °C {s.after}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section>
        <h3>{s.work}</h3>
        <ul className={styles.list}>
          {report.work.map((w) => (
            <li key={`${w.verb}:${w.target}`}>
              {m.service.actions.verbs[w.verb]}: {targetName(m, w.target)}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>{s.observations}</h3>
        {report.observations.length === 0 ? (
          <p>{s.none}</p>
        ) : (
          <ul className={styles.list}>
            {report.observations.map((p, i) => (
              <li key={`${p.code}-${i}`}>
                {m.service.penalties[p.code]} <span className={styles.points}>−{p.points}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button type="button" className={styles.restart} onClick={() => restart()}>
        {m.service.restart}
      </button>
    </div>
  )
}
