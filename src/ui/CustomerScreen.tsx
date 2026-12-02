import { useMessages } from '../i18n'
import type { Screen } from '../state/screen'
import { useServiceStore } from '../state/serviceStore'
import styles from './CustomerScreen.module.css'

function caption(m: ReturnType<typeof useMessages>, screen: Screen): string {
  const s = m.service.screen
  switch (screen.kind) {
    case 'off':
      return s.off
    case 'no-signal':
      return s.noSignal
    case 'no-image':
      return s.noImage(s.beeps[screen.beep])
    case 'fan-warning':
      return s.fanWarning
    case 'artifacts':
      return s.artifacts
    case 'desktop':
      return s.desktop
  }
}

/** Bloques de color sueltos, como los artefactos de una GPU recalentada. */
const GLITCH = [
  [8, 6, 34, 3, '#C04BD0'],
  [52, 14, 20, 6, '#3FC9C2'],
  [18, 22, 46, 2, '#C04BD0'],
  [70, 4, 12, 18, '#3FC9C2'],
  [30, 30, 8, 8, '#C04BD0'],
] as const

/** El monitor del cliente: lo que se vería en pantalla en cada momento. */
export function CustomerScreen() {
  const m = useMessages()
  const screen = useServiceStore((s) => s.screen)
  const text = caption(m, screen)

  return (
    <figure className={styles.monitor}>
      <div className={styles.panel} data-kind={screen.kind} aria-hidden="true">
        {screen.kind === 'desktop' || screen.kind === 'artifacts' ? (
          <svg viewBox="0 0 96 40" className={styles.image}>
            <rect x="4" y="30" width="88" height="6" rx="1" fill="#16232E" opacity="0.55" />
            <rect x="8" y="6" width="10" height="8" rx="1" fill="#E6EBEF" opacity="0.8" />
            <rect x="8" y="17" width="10" height="8" rx="1" fill="#E6EBEF" opacity="0.8" />
            {screen.kind === 'artifacts' &&
              GLITCH.map(([x, y, w, h, color]) => (
                <rect key={`${x}:${y}`} x={x} y={y} width={w} height={h} fill={color} />
              ))}
          </svg>
        ) : (
          <span className={styles.message}>{screen.kind === 'off' ? '' : text}</span>
        )}
      </div>
      <figcaption className={styles.caption}>
        <span className={styles.title}>{m.service.screen.title}</span>
        <span>{text}</span>
      </figcaption>
    </figure>
  )
}
