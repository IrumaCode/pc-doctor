import type { CauseId } from './codes'
import type {
  ComponentState,
  FanHeader,
  FanState,
  MachineState,
  MachineType,
  PowerState,
  ServiceMode,
  SessionState,
  SmartState,
  Verb,
} from './types'

/**
 * Condiciones declarativas sobre el estado. Los escenarios se escriben solo con
 * estos datos, sin funciones, para que agregar uno no toque el motor.
 */
export type Check =
  | { type: 'flag'; flag: string }
  | {
      type: 'component'
      id: string
      field: 'installed' | 'seated' | 'connected'
      equals: boolean
    }
  | {
      type: 'level'
      id: string
      field: 'dust' | 'health' | 'paste' | 'fan-health'
      atMost?: number
      atLeast?: number
    }
  | { type: 'fan'; id: string; header?: FanHeader; unobstructed?: boolean }
  | { type: 'power'; field: keyof PowerState; equals: boolean }
  | { type: 'strap'; equals: boolean }
  | { type: 'panel'; id: string; open: boolean }
  | { type: 'screws-in'; holder: string }
  | { type: 'diagnosis'; cause: string }
  | { type: 'steps-done' }

export interface ActionPattern {
  verb: Verb
  /** Si se omite, cualquier objetivo cuenta. */
  targets?: string[]
}

export interface StepSpec {
  id: string
  /** Acciones que pertenecen a este paso: sirven para detectar el desorden. */
  matches: ActionPattern[]
  /** Cuándo se da por hecho. */
  done: Check[]
}

export type ComponentPatch = Partial<
  Omit<ComponentState, 'id' | 'kind' | 'fan' | 'smart' | 'thermalPaste'>
> & {
  fan?: Partial<FanState>
  smart?: Partial<SmartState>
  thermalPaste?: { quality: number }
}

export interface ScenarioSetup {
  power?: Partial<PowerState>
  components?: Record<string, ComponentPatch>
}

export interface ScenarioSpec {
  id: string
  machineType: MachineType
  mode: ServiceMode
  /** Clave de i18n con lo que cuenta el cliente. */
  symptom: string
  /** Falla sembrada sobre el equipo base. */
  setup: ScenarioSetup
  /** Piezas que de verdad hay que reemplazar. Cualquier otra cuesta al cliente. */
  faulty: string[]
  /** Causa raíz y pruebas que la sostienen. `null` en el preventivo. */
  diagnosis: { cause: CauseId; evidence: string[] } | null
  /** Penalizar los pasos hechos fuera de orden. */
  enforceOrder: boolean
  steps: StepSpec[]
  success: Check[]
}

export interface SimulationState {
  scenario: ScenarioSpec
  machine: MachineState
  session: SessionState
}
