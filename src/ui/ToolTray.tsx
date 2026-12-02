import { type KeyboardEvent, useRef } from 'react'
import { TOOL_IDS, type ToolId } from '../engine'
import { useMessages } from '../i18n'
import { useServiceStore } from '../state/serviceStore'
import styles from './ToolTray.module.css'

const TOOLS: readonly (ToolId | null)[] = [null, ...TOOL_IDS]

/** Bandeja de herramientas del banco: una sola en la mano a la vez. */
export function ToolTray() {
  const m = useMessages()
  const tool = useServiceStore((s) => s.tool)
  const holdBlades = useServiceStore((s) => s.holdBlades)
  const setTool = useServiceStore((s) => s.setTool)
  const setHoldBlades = useServiceStore((s) => s.setHoldBlades)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  const name = (t: ToolId | null) => (t === null ? m.service.tools.hands : m.service.tools.names[t])

  // Grupo de opción única: las flechas eligen y mueven el foco, como en un radio.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (step === undefined) return
    event.preventDefault()
    const next = (TOOLS.indexOf(tool) + step + TOOLS.length) % TOOLS.length
    setTool(TOOLS[next] ?? null)
    buttons.current[next]?.focus()
  }

  return (
    <div className={styles.tray} data-tour="tools">
      <div
        className={styles.tools}
        role="radiogroup"
        aria-label={m.service.tools.label}
        onKeyDown={onKeyDown}
      >
        {TOOLS.map((t, i) => (
          <button
            key={t ?? 'hands'}
            ref={(node) => {
              buttons.current[i] = node
            }}
            type="button"
            role="radio"
            aria-checked={tool === t}
            tabIndex={tool === t ? 0 : -1}
            className={styles.tool}
            onClick={() => setTool(t)}
          >
            {name(t)}
          </button>
        ))}
      </div>
      {tool === 'compressed-air' && (
        <label className={styles.option}>
          <input
            type="checkbox"
            checked={holdBlades}
            onChange={(event) => setHoldBlades(event.target.checked)}
          />
          {m.service.tools.holdBlades}
        </label>
      )}
    </div>
  )
}
