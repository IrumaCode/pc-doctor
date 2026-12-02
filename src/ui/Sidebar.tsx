import { type KeyboardEvent, useRef, useState } from 'react'
import { useMessages } from '../i18n'
import { PartList } from './PartList'
import styles from './Sidebar.module.css'
import { StepList } from './StepList'

type Tab = 'steps' | 'parts'
const TABS: readonly Tab[] = ['steps', 'parts']

/** Panel izquierdo: la checklist del servicio y la lista de piezas. */
export function Sidebar() {
  const m = useMessages()
  const [tab, setTab] = useState<Tab>('steps')
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next = (TABS.indexOf(tab) + 1) % TABS.length
    setTab(TABS[next] ?? 'steps')
    refs.current[next]?.focus()
  }

  return (
    <div className={styles.sidebar} data-tour="steps">
      <div className={styles.tabs} role="tablist" aria-label={m.service.tabs.label} onKeyDown={onKeyDown}>
        {TABS.map((t, i) => (
          <button
            key={t}
            ref={(node) => {
              refs.current[i] = node
            }}
            id={`tab-${t}`}
            type="button"
            role="tab"
            aria-selected={tab === t}
            aria-controls={`panel-${t}`}
            tabIndex={tab === t ? 0 : -1}
            className={styles.tab}
            onClick={() => setTab(t)}
          >
            {m.service.tabs[t]}
          </button>
        ))}
      </div>
      <div
        id={`panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className={styles.panel}
      >
        {tab === 'steps' ? <StepList /> : <PartList />}
      </div>
    </div>
  )
}
