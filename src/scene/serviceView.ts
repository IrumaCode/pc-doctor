import type { SimulationState } from '../engine'
import type { ViewMode } from '../state/viewStore'
import { PARTS, type PartId } from './catalog'

// Del estado del motor a la escena: dónde queda cada pieza, qué tan sucia está
// y a qué velocidad giran sus ventiladores.

/** Cuánto se separa un cable desconectado de su conector. */
export const CABLE_GAP = 0.03
/** Cuánto asoma una pieza mal asentada fuera de su ranura. */
export const UNSEATED_GAP = 0.006

/** Distancia por su eje a la que descansa una pieza según el estado físico. */
export function restingLift(sim: SimulationState, id: PartId): number {
  const { travel } = PARTS[id]
  if (sim.machine.panels[id]?.open) return travel
  const c = sim.machine.components[id]
  if (!c) return 0
  if (!c.installed) return travel
  if (c.kind === 'cable' && !c.connected) return Math.min(travel, CABLE_GAP)
  // Además del ladeo que dibuja la pieza, asoma un poco fuera de su ranura.
  if (!c.seated) return Math.min(travel, UNSEATED_GAP)
  return 0
}

/** Desplazamiento total: el del diagrama explosionado o el del estado físico. */
export function effectiveLift(mode: ViewMode, sim: SimulationState, id: PartId): number {
  const resting = restingLift(sim, id)
  return mode === 'exploded' ? Math.max(PARTS[id].travel, resting) : resting
}

export function dustOf(sim: SimulationState, id: PartId): number {
  return sim.machine.components[id]?.dust ?? 0
}

/** Vueltas del ventilador de la pieza, de 0 a 1. Cero con el equipo apagado. */
export function fanSpeed(sim: SimulationState, id: PartId): number {
  const fan = sim.machine.components[id]?.fan
  if (!fan || !sim.machine.power.running) return 0
  if (fan.header === null || fan.obstructedBy !== null) return 0
  return fan.health
}
