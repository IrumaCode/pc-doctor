import { useEffect, useRef, useState } from 'react'
import { useMessages } from '../i18n'
import { useOnboarding } from '../state/onboardingStore'
import { useProgressStore } from '../state/progressStore'
import { useServiceStore } from '../state/serviceStore'
import { useViewStore } from '../state/viewStore'
import { ORDERS } from './orders'
import styles from './Welcome.module.css'

type Mode = 'preventive' | 'corrective'

const CORRECTIVES = ORDERS.filter((o) => o.mode === 'corrective').map((o) => o.id)

/** Una falla cualquiera, como llega un equipo real al taller. */
function randomCorrective(): string {
  return CORRECTIVES[Math.floor(Math.random() * CORRECTIVES.length)] ?? 'e1'
}

/**
 * Bienvenida: qué es esto, qué equipo y qué servicio. Detrás se ve el banco
 * con el equipo abriéndose en diagrama explosionado.
 */
export function Welcome() {
  const m = useMessages()
  const w = m.service.welcome
  const open = useOnboarding((s) => s.welcomeOpen)
  const close = useOnboarding((s) => s.closeWelcome)
  const startTour = useOnboarding((s) => s.startTour)
  const markWelcomed = useProgressStore((s) => s.markWelcomed)
  const restart = useServiceStore((s) => s.restart)
  const inProgress = useServiceStore(
    (s) => s.sim.session.status === 'active' && s.sim.session.log.length > 0,
  )
  const [mode, setMode] = useState<Mode>('preventive')
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const begin = (tour: boolean) => {
    const view = useViewStore.getState()
    view.select(null)
    view.setMode('assembled')
    restart(mode === 'preventive' ? 'preventive' : randomCorrective())
    markWelcomed()
    if (tour) startTour()
    else close()
  }

  const leave = () => {
    markWelcomed()
    close()
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="bienvenida-titulo"
      onCancel={leave}
      onClose={() => open && leave()}
    >
      <form
        method="dialog"
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          begin(false)
        }}
      >
        <header className={styles.header}>
          <h2 id="bienvenida-titulo">{m.app.name}</h2>
          <p className={styles.tagline}>{w.tagline}</p>
        </header>

        <p className={styles.question}>{w.question}</p>

        <fieldset className={styles.machines}>
          <legend className="visually-hidden">{w.machine}</legend>
          <label className={styles.machine}>
            <input type="radio" name="equipo" value="desktop" defaultChecked />
            <span className={styles.machineName}>{w.desktop}</span>
          </label>
          <label className={styles.machine} data-disabled="true">
            <input type="radio" name="equipo" value="laptop" disabled />
            <span className={styles.machineName}>{w.laptop}</span>
            <span className={styles.soon}>{w.laptopSoon}</span>
          </label>
        </fieldset>

        <fieldset className={styles.modes}>
          <legend className={styles.legend}>{w.mode}</legend>
          {(['preventive', 'corrective'] as const).map((value) => (
            <label key={value} className={styles.mode}>
              <input
                type="radio"
                name="servicio"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
              />
              <span>
                <span className={styles.modeName}>{w[value]}</span>
                <span className={styles.modeHint}>
                  {value === 'preventive' ? w.preventiveHint : w.correctiveHint}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        <div className={styles.actions}>
          <button type="submit" className={styles.primary}>
            {w.start}
          </button>
          {inProgress && (
            <button type="button" className={styles.secondary} onClick={leave}>
              {w.resume}
            </button>
          )}
          <button type="button" className={styles.link} onClick={() => begin(true)}>
            {w.tour}
          </button>
        </div>
      </form>
    </dialog>
  )
}
