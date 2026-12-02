import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { useMessages } from '../i18n'
import { PART_IDS } from '../scene/catalog'
import { useViewStore } from '../state/viewStore'
import styles from './PartList.module.css'

/**
 * Lista de piezas en orden de retiro. Es el camino de teclado hacia la escena:
 * el foco señala la pieza y Enter la selecciona.
 */
export function PartList() {
  const m = useMessages()
  const selectedId = useViewStore((s) => s.selectedId)
  const hoveredId = useViewStore((s) => s.hoveredId)
  const hover = useViewStore((s) => s.hover)
  const select = useViewStore((s) => s.select)
  const [cursor, setCursor] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  // La pieza seleccionada desde la escena debe quedar a la vista en la lista.
  useEffect(() => {
    if (!selectedId) return
    buttons.current[PART_IDS.indexOf(selectedId)]?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    })
  }, [selectedId])

  const moveTo = (index: number) => {
    const next = (index + PART_IDS.length) % PART_IDS.length
    setCursor(next)
    buttons.current[next]?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLOListElement>) => {
    const step: Record<string, () => void> = {
      ArrowDown: () => moveTo(cursor + 1),
      ArrowRight: () => moveTo(cursor + 1),
      ArrowUp: () => moveTo(cursor - 1),
      ArrowLeft: () => moveTo(cursor - 1),
      Home: () => moveTo(0),
      End: () => moveTo(PART_IDS.length - 1),
    }
    const action = step[event.key]
    if (!action) return
    event.preventDefault()
    action()
  }

  return (
    <nav className={styles.panel} aria-labelledby="piezas-titulo">
      <header className={styles.header}>
        <h2 id="piezas-titulo">{m.list.title}</h2>
        <p>{m.list.hint}</p>
      </header>
      <ol className={styles.list} onKeyDown={onKeyDown}>
        {PART_IDS.map((id, index) => (
          <li key={id}>
            <button
              ref={(node) => {
                buttons.current[index] = node
              }}
              type="button"
              className={styles.item}
              tabIndex={index === cursor ? 0 : -1}
              aria-pressed={selectedId === id}
              data-hovered={hoveredId === id || undefined}
              onClick={() => {
                setCursor(index)
                select(selectedId === id ? null : id)
              }}
              onFocus={() => {
                setCursor(index)
                hover(id)
              }}
              onBlur={() => hover(null)}
              onPointerEnter={() => hover(id)}
              onPointerLeave={() => hover(null)}
            >
              <span className={styles.order} aria-hidden="true">
                {index + 1}
              </span>
              {m.parts[id].name}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
