import { type KeyboardEvent, lazy, Suspense } from 'react'
import { useMessages } from '../i18n'
import { cameraActions } from '../scene/rigs/cameraBridge'
import { useViewStore, type ViewMode } from '../state/viewStore'
import { Notices } from './Notices'
import { SceneBoundary } from './SceneBoundary'
import styles from './Stage.module.css'
import { ThermalPanel } from './ThermalPanel'

// three y la escena pesan: se descargan aparte, después de pintar la interfaz.
const Workbench = lazy(() => import('../scene/Workbench'))

const ORBIT_STEP = Math.PI / 12
const DOLLY_STEP = 0.25

const KEYS: Record<string, () => void> = {
  ArrowLeft: () => cameraActions.orbit(-ORBIT_STEP, 0),
  ArrowRight: () => cameraActions.orbit(ORBIT_STEP, 0),
  ArrowUp: () => cameraActions.orbit(0, -ORBIT_STEP / 2),
  ArrowDown: () => cameraActions.orbit(0, ORBIT_STEP / 2),
  '+': () => cameraActions.dolly(DOLLY_STEP),
  '=': () => cameraActions.dolly(DOLLY_STEP),
  '-': () => cameraActions.dolly(-DOLLY_STEP),
  '0': () => cameraActions.reset(),
}

function onSceneKey(event: KeyboardEvent<HTMLDivElement>) {
  if (event.target !== event.currentTarget) return
  const action = KEYS[event.key]
  if (!action) return
  event.preventDefault()
  action()
}

const MODES: readonly ViewMode[] = ['assembled', 'exploded', 'thermal']

function ViewToggle() {
  const m = useMessages()
  const mode = useViewStore((s) => s.mode)
  const setMode = useViewStore((s) => s.setMode)

  return (
    <div className={styles.toggle} role="group" aria-label={m.view.label} data-tour="view">
      {MODES.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          onClick={() => setMode(value)}
        >
          {m.view[value]}
        </button>
      ))}
    </div>
  )
}

function CameraButtons() {
  const m = useMessages()
  return (
    <div className={styles.camera} role="group" aria-label={m.camera.label}>
      <button
        type="button"
        aria-label={m.camera.zoomIn}
        title={m.camera.zoomIn}
        onClick={() => cameraActions.dolly(DOLLY_STEP)}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={m.camera.zoomOut}
        title={m.camera.zoomOut}
        onClick={() => cameraActions.dolly(-DOLLY_STEP)}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M2.5 8h11" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={m.camera.reset}
        title={m.camera.reset}
        onClick={() => cameraActions.reset()}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none">
          <path
            d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4"
            stroke="currentColor"
            strokeWidth="1.75"
          />
        </svg>
      </button>
    </div>
  )
}

/** El banco de trabajo: la escena 3D y los controles que flotan sobre ella. */
export function Stage() {
  const m = useMessages()

  return (
    <section className={styles.stage} aria-label={m.scene.label} data-tour="scene">
      <div
        className={styles.viewport}
        role="application"
        tabIndex={0}
        aria-label={m.scene.label}
        aria-describedby="escena-ayuda"
        onKeyDown={onSceneKey}
      >
        <SceneBoundary
          fallback={
            <div className={styles.notice} role="alert">
              <h2>{m.scene.unavailableTitle}</h2>
              <p>{m.scene.unavailableBody}</p>
            </div>
          }
        >
          <Suspense
            fallback={
              <div className={styles.placeholder} role="status">
                <p>{m.scene.loading}</p>
              </div>
            }
          >
            <Workbench />
          </Suspense>
        </SceneBoundary>
      </div>
      <p id="escena-ayuda" className="visually-hidden">
        {m.scene.keyboardHelp}
      </p>
      <ThermalPanel />
      <Notices />
      <div className={styles.controls}>
        <ViewToggle />
        <CameraButtons />
      </div>
    </section>
  )
}
