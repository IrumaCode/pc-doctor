import { useEffect, useRef, useState } from 'react'
import type { EngineEvent } from '../engine'
import { type Messages, useMessages } from '../i18n'
import { useServiceStore } from '../state/serviceStore'
import { targetName } from './labels'
import styles from './Notices.module.css'

/** Tiempo en pantalla de cada aviso. */
const LIFETIME_MS = 6000
const VISIBLE = 3

type Tone = 'penalty' | 'blocked' | 'progress'

interface Notice {
  id: number
  tone: Tone
  title: string
  detail?: string
}

function toNotice(m: Messages, id: number, event: EngineEvent): Notice | null {
  const s = m.service
  switch (event.type) {
    case 'penalty':
      return { id, tone: 'penalty', title: s.penalties[event.code], detail: `${s.severity[event.severity]} · −${event.points}` }
    case 'blocked': {
      const listsParts = event.reason === 'blocked-by' || event.reason === 'screws-in'
      const names = event.details.map((d) => targetName(m, d)).join(', ')
      return {
        id,
        tone: 'blocked',
        title: s.blocked[event.reason],
        detail: listsParts ? s.blockedDetail(names) : undefined,
      }
    }
    case 'damaged':
      return { id, tone: 'penalty', title: s.notices.damaged(targetName(m, event.target)) }
    case 'step-done':
      return { id, tone: 'progress', title: s.notices.stepDone(s.steps.list[event.step]?.title ?? event.step) }
    case 'service-complete':
      return { id, tone: 'progress', title: s.notices.complete }
    case 'service-failed':
      return { id, tone: 'penalty', title: s.notices.failed }
    default:
      return null
  }
}

/**
 * Avisos sobre la escena: penalizaciones en amarillo ESD, bloqueos con su
 * explicación y avances. Se anuncian también a lectores de pantalla.
 */
export function Notices() {
  const m = useMessages()
  const [notices, setNotices] = useState<Notice[]>([])
  const seen = useRef(0)
  const messages = useRef(m)
  useEffect(() => {
    messages.current = m
  }, [m])

  useEffect(
    () =>
      useServiceStore.subscribe((state) => {
        const fresh = state.feed.filter((entry) => entry.id > seen.current)
        if (fresh.length === 0) {
          // Reinicio del servicio: el registro se vació.
          if (state.feed.length === 0) setNotices([])
          return
        }
        seen.current = fresh[fresh.length - 1]?.id ?? seen.current
        const added = fresh.flatMap(({ id, event }) => toNotice(messages.current, id, event) ?? [])
        if (added.length > 0) setNotices((current) => [...current, ...added].slice(-VISIBLE))
      }),
    [],
  )

  useEffect(() => {
    if (notices.length === 0) return
    const oldest = notices[0]
    const timer = window.setTimeout(
      () => setNotices((current) => current.filter((n) => n.id !== oldest?.id)),
      LIFETIME_MS,
    )
    return () => window.clearTimeout(timer)
  }, [notices])

  return (
    <div className={styles.notices} role="log" aria-live="polite" aria-label={m.service.notices.label}>
      {notices.map((n) => (
        <div key={n.id} className={styles.notice} data-tone={n.tone}>
          <div className={styles.text}>
            <p className={styles.title}>{n.title}</p>
            {n.detail && <p className={styles.detail}>{n.detail}</p>}
          </div>
          <button
            type="button"
            className={styles.dismiss}
            aria-label={m.service.notices.dismiss}
            onClick={() => setNotices((current) => current.filter((x) => x.id !== n.id))}
          >
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.75" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  )
}
