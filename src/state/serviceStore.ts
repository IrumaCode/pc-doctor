import { create } from 'zustand'
import {
  createScenario,
  simulate,
  type Action,
  type EngineEvent,
  type Reading,
  type SimulationState,
  type ToolId,
} from '../engine'
import { initialScreen, nextScreen, type Screen } from './screen'

// Envoltura del motor para la interfaz. El store no decide nada: manda la
// acción al motor, guarda el estado que vuelve y deja los eventos a la vista.

export type Clock = () => number

let clock: Clock = () => performance.now()

/** Las pruebas fijan el reloj para que los tiempos sean deterministas. */
export function setClock(next: Clock): void {
  clock = next
}

export const DEFAULT_SCENARIO = 'preventive'
const FEED_LIMIT = 40

export interface FeedEntry {
  id: number
  event: EngineEvent
}

export interface ServiceState {
  scenarioId: string
  sim: SimulationState
  /** Origen del reloj del servicio, en la escala de `clock`. */
  startedAt: number
  /** Últimos eventos, para avisos y efectos. */
  feed: FeedEntry[]
  /** Última lectura de cada tipo y objetivo. */
  readings: Record<string, Reading>
  /** Lo que muestra el monitor del cliente. */
  screen: Screen
  /** Herramienta en la mano; `null` son las manos. */
  tool: ToolId | null
  /** Sujetar las aspas al soplar un ventilador. */
  holdBlades: boolean
  dispatch: (action: Omit<Action, 'at'>) => EngineEvent[]
  setTool: (tool: ToolId | null) => void
  setHoldBlades: (hold: boolean) => void
  restart: (scenarioId?: string) => void
  /** Retoma un servicio guardado, con el reloj donde quedó. */
  resume: (scenarioId: string, sim: SimulationState) => void
}

export function readingKey(reading: Reading): string {
  switch (reading.kind) {
    case 'smart':
    case 'inspection':
      return `${reading.kind}:${reading.target}`
    default:
      return reading.kind
  }
}

let nextId = 1

function fresh(scenarioId: string) {
  const sim = createScenario('desktop', scenarioId)
  return {
    scenarioId,
    sim,
    screen: initialScreen(sim),
    startedAt: clock(),
    feed: [],
    readings: {},
    tool: null,
    holdBlades: false,
  }
}

export const useServiceStore = create<ServiceState>((set, get) => ({
  ...fresh(DEFAULT_SCENARIO),

  dispatch: (input) => {
    const { sim, startedAt, feed, readings, screen } = get()
    const at = Math.max(0, Math.round(clock() - startedAt))
    const { state, events } = simulate(sim, { ...input, at })
    const nextReadings = { ...readings }
    for (const event of events) {
      if (event.type === 'reading') nextReadings[readingKey(event.reading)] = event.reading
    }
    const entries = events.map((event) => ({ id: nextId++, event }))
    set({
      sim: state,
      screen: nextScreen(screen, events, state),
      feed: [...feed, ...entries].slice(-FEED_LIMIT),
      readings: nextReadings,
    })
    return events
  },

  setTool: (tool) => set({ tool }),
  setHoldBlades: (holdBlades) => set({ holdBlades }),
  restart: (scenarioId = get().scenarioId) => set(fresh(scenarioId)),
  resume: (scenarioId, sim) =>
    set({
      ...fresh(scenarioId),
      sim,
      screen: initialScreen(sim),
      startedAt: clock() - sim.session.elapsedMs,
    }),
}))
