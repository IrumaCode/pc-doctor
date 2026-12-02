import { useEffect } from 'react'
import styles from './App.module.css'
import { LOCALES, useLocaleStore, useMessages } from './i18n'
import { useViewStore } from './state/viewStore'
import { PartCard } from './ui/PartCard'
import { PartList } from './ui/PartList'
import { Stage } from './ui/Stage'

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

export function App() {
  const m = useMessages()
  const locale = useLocaleStore((s) => s.locale)
  const select = useViewStore((s) => s.select)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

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
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
            <rect x="1" y="1" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M7 1v3M13 1v3M7 16v3M13 16v3M1 7h3M1 13h3M16 7h3M16 13h3" stroke="currentColor" strokeWidth="1.5" />
            <rect x="7" y="7" width="6" height="6" fill="var(--cobre)" />
          </svg>
          {m.app.name}
        </h1>
        <LanguageSwitch />
      </header>
      <main className={styles.work}>
        <PartList />
        <Stage />
        <PartCard />
      </main>
    </div>
  )
}
