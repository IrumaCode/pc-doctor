import { useEffect, useState } from 'react'
import styles from './App.module.css'
import { LOCALES, useLocaleStore, useMessages } from './i18n'
import { useServiceStore } from './state/serviceStore'
import { useViewStore } from './state/viewStore'
import { formatTime } from './ui/labels'
import { NewOrderDialog } from './ui/NewOrderDialog'
import { ServiceOrder } from './ui/ServiceOrder'
import { Tour } from './ui/Tour'
import { Welcome } from './ui/Welcome'
import { useOnboarding } from './state/onboardingStore'
import { orderNumber, useOrdersDialog } from './ui/orders'
import { PartCard } from './ui/PartCard'
import { Sidebar } from './ui/Sidebar'
import { Stage } from './ui/Stage'
import { ToolTray } from './ui/ToolTray'

function LanguageSwitch() {
  const m = useMessages()
  const locale = useLocaleStore((s) => s.locale)
  const setLocale = useLocaleStore((s) => s.setLocale)

  return (
    <div className={styles.language} role="group" aria-label={m.app.language}>
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={locale === code}
          onClick={() => setLocale(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

/** Reloj del servicio: corre en pantalla mientras el servicio está activo. */
function useServiceClock(): number {
  const startedAt = useServiceStore((s) => s.startedAt)
  const status = useServiceStore((s) => s.sim.session.status)
  const finalMs = useServiceStore((s) => s.sim.session.elapsedMs)
  const [now, setNow] = useState(() => performance.now())

  useEffect(() => {
    if (status !== 'active') return
    const timer = window.setInterval(() => setNow(performance.now()), 1000)
    return () => window.clearInterval(timer)
  }, [status])

  return status === 'active' ? now - startedAt : finalMs
}

/** Orden de servicio en curso: número, motivo, tiempo y puntaje. */
function OrderBar() {
  const m = useMessages()
  const s = m.service
  const symptom = useServiceStore((state) => state.sim.scenario.symptom)
  const scenarioId = useServiceStore((state) => state.scenarioId)
  const score = useServiceStore((state) => state.sim.session.score)
  const showOrders = useOrdersDialog((state) => state.show)
  const elapsed = useServiceClock()

  return (
    <div className={styles.order}>
      <p className={styles.reason}>
        <span className={styles.orderNumber}>
          {s.order} {orderNumber(scenarioId)}
        </span>
        <span className={styles.symptom}>{s.symptoms[symptom] ?? symptom}</span>
      </p>
      <dl className={styles.figures}>
        <div>
          <dt>{s.time}</dt>
          <dd>{formatTime(elapsed)}</dd>
        </div>
        <div>
          <dt>{s.score}</dt>
          <dd>{score}</dd>
        </div>
      </dl>
      <button type="button" className={styles.restart} onClick={showOrders}>
        {s.orders.open}
      </button>
    </div>
  )
}

export function App() {
  const m = useMessages()
  const locale = useLocaleStore((s) => s.locale)
  const select = useViewStore((s) => s.select)
  const openWelcome = useOnboarding((s) => s.openWelcome)
  const startTour = useOnboarding((s) => s.startTour)

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = m.app.title
  }, [locale, m.app.title])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && useViewStore.getState().selectedId) select(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [select])

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.brand}>
          <button type="button" className={styles.home} onClick={openWelcome} title={m.service.welcome.home}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <rect x="1" y="1" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M7 1v3M13 1v3M7 16v3M13 16v3M1 7h3M1 13h3M16 7h3M16 13h3" stroke="currentColor" strokeWidth="1.5" />
              <rect x="7" y="7" width="6" height="6" fill="var(--cobre)" />
            </svg>
            {m.app.name}
          </button>
        </h1>
        <OrderBar />
        <button type="button" className={styles.help} onClick={startTour}>
          {m.service.welcome.help}
        </button>
        <LanguageSwitch />
      </header>
      <main className={styles.work}>
        <Sidebar />
        <div className={styles.bench}>
          <Stage />
          <ToolTray />
        </div>
        <PartCard />
      </main>
      <NewOrderDialog />
      <ServiceOrder />
      <Welcome />
      <Tour />
    </div>
  )
}
