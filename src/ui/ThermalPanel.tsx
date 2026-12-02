import { useMessages } from '../i18n'
import { THERMAL_STOPS } from '../scene/effects/thermalMap'
import type { ThermalSet } from '../scene/effects/thermalMap'
import { useServiceStore } from '../state/serviceStore'
import { useViewStore } from '../state/viewStore'
import styles from './ThermalPanel.module.css'

const SETS: readonly ThermalSet[] = ['before', 'after']

/** Leyenda y selector de la termografía. El gradiente solo aparece aquí y en la escena. */
export function ThermalPanel() {
  const m = useMessages()
  const t = m.service.thermal
  const mode = useViewStore((s) => s.mode)
  const thermalSet = useViewStore((s) => s.thermalSet)
  const setThermalSet = useViewStore((s) => s.setThermalSet)
  const before = useServiceStore((s) => s.sim.session.tempsBefore)
  const after = useServiceStore((s) => s.sim.session.tempsAfter)

  if (mode !== 'thermal') return null
  const temps = thermalSet === 'before' ? before : after
  const gradient = `linear-gradient(90deg, ${THERMAL_STOPS.map(
    (s, i) => `${s.color} ${(i / (THERMAL_STOPS.length - 1)) * 100}%`,
  ).join(', ')})`

  return (
    <section className={styles.panel} aria-labelledby="termografia-titulo">
      <h2 id="termografia-titulo">{t.title}</h2>
      {before === null ? (
        <p className={styles.note}>{t.empty}</p>
      ) : (
        <>
          <div className={styles.sets} role="group" aria-label={t.title}>
            {SETS.map((set) => (
              <button
                key={set}
                type="button"
                aria-pressed={thermalSet === set}
                onClick={() => setThermalSet(set)}
              >
                {t[set]}
              </button>
            ))}
          </div>
          <dl className={styles.values}>
            {Object.entries(temps ?? {}).map(([id, c]) => (
              <div key={id}>
                <dt>{m.service.readings.sensors[id] ?? id}</dt>
                <dd>{c.toFixed(1)} °C</dd>
              </div>
            ))}
          </dl>
          <div className={styles.legend}>
            <span className={styles.bar} style={{ background: gradient }} aria-hidden="true" />
            <span className={styles.ticks}>
              {THERMAL_STOPS.map((s) => (
                <span key={s.c}>{s.c} °C</span>
              ))}
            </span>
          </div>
          <p className={styles.note}>{t.note}</p>
        </>
      )}
    </section>
  )
}
