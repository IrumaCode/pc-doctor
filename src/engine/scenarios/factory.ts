import type { ComponentPatch, ScenarioSpec, SimulationState } from '../model/scenario'
import type { ComponentState, MachineState, MachineType } from '../model/types'
import { START_SCORE } from '../scoring'
import { createDesktop } from './desktop/machine'
import { DESKTOP_SCENARIOS } from './desktop/scenarios'

/** Equipos base por tipo. El portátil llega en la fase 7 con sus propios datos. */
const MACHINES: Partial<Record<MachineType, () => MachineState>> = {
  desktop: createDesktop,
}

const SCENARIOS: Record<MachineType, readonly ScenarioSpec[]> = {
  desktop: DESKTOP_SCENARIOS,
  laptop: [],
}

function patchComponent(c: ComponentState, patch: ComponentPatch): ComponentState {
  const { fan, smart, thermalPaste, ...rest } = patch
  return {
    ...c,
    ...rest,
    fan: fan && c.fan ? { ...c.fan, ...fan } : c.fan,
    smart: smart && c.smart ? { ...c.smart, ...smart } : c.smart,
    thermalPaste: thermalPaste ?? c.thermalPaste,
  }
}

/** Arma el estado inicial de un escenario sobre un equipo dado. */
export function createSimulation(spec: ScenarioSpec, base: MachineState): SimulationState {
  const machine = structuredClone(base)
  Object.assign(machine.power, spec.setup.power)
  for (const [id, patch] of Object.entries(spec.setup.components ?? {})) {
    const c = machine.components[id]
    if (!c) throw new Error(`El escenario ${spec.id} parcha una pieza que no existe: ${id}`)
    machine.components[id] = patchComponent(c, patch)
  }

  return {
    scenario: structuredClone(spec),
    machine,
    session: {
      mode: spec.mode,
      status: 'active',
      esdStrapOn: false,
      toolInHand: null,
      log: [],
      penalties: [],
      score: START_SCORE,
      startedAt: null,
      elapsedMs: 0,
      flags: [],
      evidence: [],
      diagnosis: null,
      stepsDone: [],
      tempsBefore: null,
      tempsAfter: null,
      mat: [],
    },
  }
}

export function listScenarios(type: MachineType): string[] {
  return SCENARIOS[type].map((s) => s.id)
}

/** Fábrica de escenarios: el tipo de equipo elige los datos, nunca el código. */
export function createScenario(type: MachineType, id: string): SimulationState {
  const spec = SCENARIOS[type].find((s) => s.id === id)
  if (!spec) throw new Error(`No existe el escenario ${id} para ${type}`)
  const machine = MACHINES[type]
  if (!machine) throw new Error(`Todavía no hay equipo base de tipo ${type}`)
  return createSimulation(spec, machine())
}
