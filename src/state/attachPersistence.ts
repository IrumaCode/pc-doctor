import { useLocaleStore, type Locale } from '../i18n'
import { useOnboarding } from './onboardingStore'
import {
  SAVE_VERSION,
  browserStorage,
  readProgress,
  writeProgress,
  type KeyValueStore,
} from './persistence'
import { useProgressStore } from './progressStore'
import { useServiceStore } from './serviceStore'

function preferredLocale(): Locale {
  const language = typeof navigator === 'undefined' ? '' : navigator.language
  return language.toLowerCase().startsWith('en') ? 'en' : 'es'
}

/**
 * Carga el progreso guardado en los stores y guarda cada cambio. Devuelve la
 * función que deja de escuchar, para las pruebas.
 */
export function attachPersistence(storage: KeyValueStore | null = browserStorage()): () => void {
  const saved = readProgress(storage)
  useLocaleStore.getState().setLocale(saved.locale ?? preferredLocale())
  useProgressStore.setState({ welcomed: saved.welcomed, records: saved.records })
  if (saved.current) useServiceStore.getState().resume(saved.current.scenarioId, saved.current.sim)
  useOnboarding.setState({ welcomeOpen: !saved.welcomed })

  const persist = () => {
    const { scenarioId, sim } = useServiceStore.getState()
    const { welcomed, records } = useProgressStore.getState()
    writeProgress(storage, {
      version: SAVE_VERSION,
      locale: useLocaleStore.getState().locale,
      welcomed,
      records,
      current: sim.session.status === 'active' && sim.session.log.length > 0 ? { scenarioId, sim } : null,
    })
  }

  const unsubscribers = [
    useServiceStore.subscribe((state, previous) => {
      const { session } = state.sim
      const finished = previous.sim.session.status === 'active' && session.status === 'complete'
      if (finished && state.scenarioId === previous.scenarioId) {
        useProgressStore.getState().addCompletion(state.scenarioId, session.score, session.elapsedMs)
      }
      persist()
    }),
    useProgressStore.subscribe(persist),
    useLocaleStore.subscribe(persist),
  ]
  return () => unsubscribers.forEach((stop) => stop())
}
