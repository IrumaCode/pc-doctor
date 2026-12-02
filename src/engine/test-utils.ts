// Ayudas solo para pruebas: encadenar acciones sin escribir los tiempos a mano.

import type { EngineEvent } from './model/events'
import type { SimulationState } from './model/scenario'
import type {
  Action,
  ActionOptions,
  ComponentState,
  FanState,
  MachineState,
  ToolId,
  Verb,
} from './model/types'
import { simulate } from './simulation'

export type Step = Omit<Action, 'at'>

export const a = (
  verb: Verb,
  target = 'machine',
  tool: ToolId | null = null,
  options?: ActionOptions,
): Step => ({ verb, target, tool, options })

export interface Played {
  state: SimulationState
  events: EngineEvent[]
}

/**
 * Juega las acciones en orden, un segundo entre cada una. Falla si alguna queda
 * bloqueada, salvo que se pida lo contrario: así un camino roto se nota enseguida.
 */
export function play(state: SimulationState, steps: readonly Step[], allowBlocked = false): Played {
  let current = state
  const events: EngineEvent[] = []
  for (const step of steps) {
    const at = (current.session.log.at(-1)?.at ?? 0) + 1000
    const result = simulate(current, { ...step, at })
    const blocked = result.events.find((e) => e.type === 'blocked')
    if (blocked && !allowBlocked) {
      throw new Error(`${step.verb} ${step.target} bloqueado: ${JSON.stringify(blocked)}`)
    }
    current = result.state
    events.push(...result.events)
  }
  return { state: current, events }
}

/** Una sola acción, devolviendo solo sus eventos. */
export function once(state: SimulationState, step: Step): Played {
  return play(state, [step], true)
}

/** Pieza del equipo; falla la prueba si no existe. */
export function part(machine: MachineState, id: string): ComponentState {
  const component = machine.components[id]
  if (!component) throw new Error(`No existe la pieza ${id}`)
  return component
}

export function fanOf(component: ComponentState): FanState {
  if (!component.fan) throw new Error(`${component.id} no tiene ventilador`)
  return component.fan
}

export const codes = (events: readonly EngineEvent[]): string[] =>
  events.flatMap((e) => (e.type === 'penalty' ? [e.code] : []))

export const blockedReason = (events: readonly EngineEvent[]): string | undefined =>
  events.find((e): e is Extract<EngineEvent, { type: 'blocked' }> => e.type === 'blocked')?.reason

// Secuencias que se repiten en casi todos los servicios de escritorio.

export const POWER_DOWN: Step[] = [
  a('shutdown'),
  a('psu-switch', 'machine', null, { on: false }),
  a('unplug'),
  a('drain'),
]

export const POWER_DOWN_STOPPED: Step[] = [
  a('psu-switch', 'machine', null, { on: false }),
  a('unplug'),
  a('drain'),
]

export const STRAP: Step[] = [a('attach-strap', 'machine', 'esd-strap')]

export const OPEN_PANEL: Step[] = [
  a('unscrew', 'side-panel-1'),
  a('unscrew', 'side-panel-2'),
  a('open', 'side-panel'),
]

export const CLOSE_UP: Step[] = [
  a('close', 'side-panel'),
  a('screw', 'side-panel-1'),
  a('screw', 'side-panel-2'),
  a('plug-in'),
  a('psu-switch', 'machine', null, { on: true }),
]

/** Tornillos del disipador en orden de cruz. */
export const COOLER_CROSS = ['cooler-1', 'cooler-3', 'cooler-2', 'cooler-4']

export const unscrewAll = (ids: readonly string[]): Step[] =>
  ids.map((id) => a('unscrew', id, 'screwdriver'))

export const screwAll = (ids: readonly string[]): Step[] =>
  ids.map((id) => a('screw', id, 'screwdriver'))

export const PASTE_JOB: Step[] = [
  a('disconnect', 'cooler'),
  ...unscrewAll(COOLER_CROSS),
  a('remove', 'cooler'),
  a('clean-paste', 'cpu', 'isopropyl'),
  a('apply-paste', 'cpu', 'thermal-paste'),
  a('install', 'cooler'),
  ...screwAll(COOLER_CROSS),
  a('connect', 'cooler'),
]
