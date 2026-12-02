import type { BlockReason } from '../model/codes'
import type { EngineEvent } from '../model/events'
import type { SimulationState } from '../model/scenario'
import type { Action, ComponentState, Verb } from '../model/types'
import type { PenaltyDraft } from '../rules/types'

export interface StrategyResult {
  events: EngineEvent[]
  penalties: PenaltyDraft[]
  blocked?: { reason: BlockReason; details: string[] }
}

/**
 * Lo que hace un verbo una vez que la cadena de reglas lo dejó pasar. Recibe
 * un borrador del estado y lo modifica; si devuelve `blocked`, se descarta.
 */
export type Strategy = (draft: SimulationState, action: Action) => StrategyResult

export type StrategyMap = Record<Verb, Strategy>

export const ok = (events: EngineEvent[] = [], penalties: PenaltyDraft[] = []): StrategyResult => ({
  events,
  penalties,
})

export const refuse = (reason: BlockReason, details: string[] = []): StrategyResult => ({
  events: [],
  penalties: [],
  blocked: { reason, details },
})

/** La cadena ya validó el tipo de objetivo: aquí solo se recupera la pieza. */
export function componentOf(draft: SimulationState, action: Action): ComponentState {
  const component = draft.machine.components[action.target]
  if (!component) throw new Error(`Pieza desconocida: ${action.target}`)
  return component
}
