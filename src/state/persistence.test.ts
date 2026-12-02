import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useLocaleStore } from '../i18n'
import { attachPersistence } from './attachPersistence'
import { useOnboarding } from './onboardingStore'
import {
  EMPTY_PROGRESS,
  SAVE_VERSION,
  STORAGE_KEY,
  readProgress,
  recordCompletion,
  writeProgress,
  type KeyValueStore,
} from './persistence'
import { useProgressStore } from './progressStore'
import { setClock, useServiceStore } from './serviceStore'

function memory(initial?: string): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(STORAGE_KEY, initial)
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  }
}

describe('lectura del guardado', () => {
  it('sin guardado, o sin almacenamiento, empieza vacío', () => {
    expect(readProgress(memory())).toEqual(EMPTY_PROGRESS)
    expect(readProgress(null)).toEqual(EMPTY_PROGRESS)
  })

  it('descarta JSON roto, versiones viejas y formas raras', () => {
    expect(readProgress(memory('{no es json'))).toEqual(EMPTY_PROGRESS)
    expect(readProgress(memory(JSON.stringify({ version: 0 })))).toEqual(EMPTY_PROGRESS)
    expect(readProgress(memory('[]'))).toEqual(EMPTY_PROGRESS)
  })

  it('se queda con lo válido y tira lo demás', () => {
    const stored = memory(
      JSON.stringify({
        version: SAVE_VERSION,
        locale: 'fr',
        welcomed: true,
        records: { e1: { bestScore: 90, bestTimeMs: 1000, completions: 1 }, e2: { bestScore: 'mucho' } },
        current: { scenarioId: 'e9', sim: {} },
      }),
    )
    expect(readProgress(stored)).toEqual({
      ...EMPTY_PROGRESS,
      welcomed: true,
      records: { e1: { bestScore: 90, bestTimeMs: 1000, completions: 1 } },
    })
  })

  it('si el almacenamiento falla al leer o escribir, sigue sin romperse', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => {
        throw new Error('lleno')
      },
    }
    expect(readProgress(broken)).toEqual(EMPTY_PROGRESS)
    expect(() => writeProgress(broken, EMPTY_PROGRESS)).not.toThrow()
  })
})

describe('récords', () => {
  it('guarda el mejor puntaje y el mejor tiempo, y cuenta las veces', () => {
    let records = recordCompletion({}, 'e1', 80, 9000)
    records = recordCompletion(records, 'e1', 95, 12000)
    records = recordCompletion(records, 'e1', 70, 7000)
    expect(records.e1).toEqual({ bestScore: 95, bestTimeMs: 7000, completions: 3 })
  })
})

describe('guardado conectado a los stores', () => {
  let stop: () => void = () => {}
  let now = 0

  beforeEach(() => {
    now = 0
    setClock(() => now)
    useServiceStore.getState().restart('preventive')
    useProgressStore.setState({ welcomed: false, records: {} })
  })

  afterEach(() => stop())

  it('la primera visita abre la bienvenida', () => {
    stop = attachPersistence(memory())
    expect(useOnboarding.getState().welcomeOpen).toBe(true)
  })

  it('guarda el servicio en curso y lo retoma con el reloj donde quedó', () => {
    const storage = memory()
    stop = attachPersistence(storage)
    now = 5000
    useServiceStore.getState().dispatch({ verb: 'shutdown', target: 'machine', tool: null })
    useLocaleStore.getState().setLocale('en')
    useProgressStore.getState().markWelcomed()
    stop()

    useServiceStore.getState().restart('e2')
    now = 20000
    stop = attachPersistence(storage)
    const { sim, scenarioId, startedAt } = useServiceStore.getState()
    expect(scenarioId).toBe('preventive')
    expect(sim.machine.power.running).toBe(false)
    expect(startedAt).toBe(now - sim.session.elapsedMs)
    expect(useLocaleStore.getState().locale).toBe('en')
    expect(useOnboarding.getState().welcomeOpen).toBe(false)
  })

  it('un servicio sin acciones no se guarda como en curso', () => {
    const storage = memory()
    stop = attachPersistence(storage)
    useProgressStore.getState().markWelcomed()
    expect(readProgress(storage).current).toBeNull()
  })

  it('al terminar un servicio anota el récord y deja de guardarlo como en curso', () => {
    const storage = memory()
    stop = attachPersistence(storage)
    const state = useServiceStore.getState()
    const done = structuredClone(state.sim)
    done.session.status = 'complete'
    done.session.score = 85
    done.session.elapsedMs = 60000
    done.session.log.push({ at: 60000, verb: 'load-test', target: 'machine', tool: 'software', outcome: 'done' })
    useServiceStore.setState({ sim: done })
    expect(useProgressStore.getState().records.preventive).toEqual({
      bestScore: 85,
      bestTimeMs: 60000,
      completions: 1,
    })
    expect(readProgress(storage).current).toBeNull()
  })
})
