import { listScenarios, type SimulationState } from '../engine'
import type { Locale } from '../i18n'

// Progreso guardado en el navegador: récords por orden, preferencias y el
// servicio en curso. Todo pasa por aquí, con versión, y cualquier dato que no
// cuadre se descarta en silencio: un guardado dañado nunca rompe la app.

export const STORAGE_KEY = 'pc-doctor'
/** Sube cuando cambia el formato del guardado o del estado del motor. */
export const SAVE_VERSION = 1

export interface OrderRecord {
  bestScore: number
  bestTimeMs: number
  completions: number
}

export interface SavedProgress {
  version: typeof SAVE_VERSION
  locale: Locale | null
  welcomed: boolean
  records: Record<string, OrderRecord>
  current: { scenarioId: string; sim: SimulationState } | null
}

export const EMPTY_PROGRESS: SavedProgress = {
  version: SAVE_VERSION,
  locale: null,
  welcomed: false,
  records: {},
  current: null,
}

/** Lo mínimo de `Storage` que hace falta; en las pruebas es un mapa. */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function validRecord(value: unknown): value is OrderRecord {
  return (
    isObject(value) &&
    typeof value.bestScore === 'number' &&
    typeof value.bestTimeMs === 'number' &&
    typeof value.completions === 'number'
  )
}

function validCurrent(value: unknown): value is SavedProgress['current'] {
  if (value === null) return true
  if (!isObject(value) || typeof value.scenarioId !== 'string') return false
  const sim = value.sim
  return (
    listScenarios('desktop').includes(value.scenarioId) &&
    isObject(sim) &&
    isObject(sim.machine) &&
    isObject(sim.session) &&
    isObject(sim.scenario) &&
    sim.scenario.id === value.scenarioId &&
    sim.session.status === 'active'
  )
}

/** Lee y valida el guardado. Lo que no se entiende se reemplaza por lo vacío. */
export function readProgress(storage: KeyValueStore | null): SavedProgress {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return EMPTY_PROGRESS
    const data: unknown = JSON.parse(raw)
    if (!isObject(data) || data.version !== SAVE_VERSION) return EMPTY_PROGRESS
    const records = isObject(data.records)
      ? Object.fromEntries(Object.entries(data.records).filter(([, r]) => validRecord(r)))
      : {}
    return {
      version: SAVE_VERSION,
      locale: data.locale === 'es' || data.locale === 'en' ? data.locale : null,
      welcomed: data.welcomed === true,
      records: records as Record<string, OrderRecord>,
      current: validCurrent(data.current) ? (data.current as SavedProgress['current']) : null,
    }
  } catch {
    return EMPTY_PROGRESS
  }
}

export function writeProgress(storage: KeyValueStore | null, progress: SavedProgress): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // Almacenamiento lleno o bloqueado: el progreso simplemente no se guarda.
  }
}

/** Suma un servicio terminado a los récords de su orden. */
export function recordCompletion(
  records: Record<string, OrderRecord>,
  scenarioId: string,
  score: number,
  timeMs: number,
): Record<string, OrderRecord> {
  const previous = records[scenarioId]
  return {
    ...records,
    [scenarioId]: previous
      ? {
          bestScore: Math.max(previous.bestScore, score),
          bestTimeMs: Math.min(previous.bestTimeMs, timeMs),
          completions: previous.completions + 1,
        }
      : { bestScore: score, bestTimeMs: timeMs, completions: 1 },
  }
}

/** El navegador, si deja usar su almacenamiento. */
export function browserStorage(): KeyValueStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}
