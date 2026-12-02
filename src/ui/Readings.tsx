import type { Reading } from '../engine'
import { useMessages } from '../i18n'
import styles from './Readings.module.css'

/** Una lectura del motor tal como la daría el instrumento o el software. */
export function ReadingView({ reading }: { reading: Reading }) {
  const m = useMessages()
  const r = m.service.readings

  switch (reading.kind) {
    case 'temps':
      return (
        <section className={styles.reading}>
          <h3>{r.temps}</h3>
          <dl className={styles.values}>
            {reading.sensors.map((s) => (
              <div key={s.id} data-status={s.status}>
                <dt>{r.sensors[s.id] ?? s.id}</dt>
                <dd>
                  <span className={styles.instrument}>{s.c.toFixed(1)} °C</span>
                  <span className={styles.status}>{r.status[s.status]}</span>
                </dd>
              </div>
            ))}
          </dl>
          {reading.artifacts && <p className={styles.alert}>{r.artifacts}</p>}
          {reading.shutdown && <p className={styles.alert}>{r.shutdown}</p>}
        </section>
      )
    case 'post':
      return (
        <section className={styles.reading}>
          <h3>{r.post}</h3>
          {reading.beep === null ? (
            <p>{r.noPower}</p>
          ) : (
            <p className={styles.instrument}>{r.beep[reading.beep]}</p>
          )}
          {reading.warnings.includes('cpu-fan-error') && <p className={styles.alert}>{r.fanError}</p>}
          {reading.beep !== null && <p className={styles.note}>{r.biosNote}</p>}
        </section>
      )
    case 'rails':
      return (
        <section className={styles.reading}>
          <h3>{r.rails}</h3>
          <dl className={styles.values}>
            {(
              [
                ['12 V', reading.volts.v12],
                ['5 V', reading.volts.v5],
                ['3.3 V', reading.volts.v3_3],
              ] as const
            ).map(([rail, volts]) => (
              <div key={rail}>
                <dt>{rail}</dt>
                <dd className={styles.instrument}>{volts.toFixed(2)} V</dd>
              </div>
            ))}
          </dl>
          <p className={reading.withinTolerance ? undefined : styles.alert}>
            {reading.withinTolerance ? r.inTolerance : r.outOfTolerance}
          </p>
        </section>
      )
    case 'smart':
      return (
        <section className={styles.reading}>
          <h3>{r.smart}</h3>
          <dl className={styles.values}>
            <div>
              <dt>{r.reallocated}</dt>
              <dd className={styles.instrument}>{reading.reallocatedSectors}</dd>
            </div>
            <div>
              <dt>{r.pending}</dt>
              <dd className={styles.instrument}>{reading.pendingSectors}</dd>
            </div>
          </dl>
          <p className={reading.verdict === 'failing' ? styles.alert : undefined}>
            {reading.verdict === 'failing' ? r.failing : r.healthy}
          </p>
        </section>
      )
    case 'inspection':
      return (
        <section className={styles.reading}>
          <h3>{r.inspection}</h3>
          <ul className={styles.findings}>
            {reading.findings.map((f) => (
              <li key={f}>{m.service.findings[f]}</li>
            ))}
          </ul>
        </section>
      )
  }
}
