import type { Target } from '../model/queries'
import type { SimulationState } from '../model/scenario'
import type { BlockReason, PenaltyCode } from '../model/codes'
import type { Action, Severity } from '../model/types'

export interface PenaltyDraft {
  code: PenaltyCode
  severity: Severity
  target: string
  /** Bandera que se marca al aplicarla, para no repetirla. */
  once?: string
  /** Daño físico que deja el error. */
  damage?: { id: string; amount: number }
}

export type RuleOutcome =
  | { type: 'pass' }
  | { type: 'penalize'; penalties: PenaltyDraft[] }
  | { type: 'block'; reason: BlockReason; details?: string[] }
  | { type: 'fail'; penalty: PenaltyDraft }

export interface RuleContext {
  state: SimulationState
  action: Action
  target: Target | null
}

/** Un eslabón de la cadena de validación. */
export interface Rule {
  id: string
  check(ctx: RuleContext): RuleOutcome
}

export const PASS: RuleOutcome = { type: 'pass' }

export const block = (reason: BlockReason, details?: string[]): RuleOutcome => ({
  type: 'block',
  reason,
  details,
})

export const penalize = (...penalties: PenaltyDraft[]): RuleOutcome =>
  penalties.length === 0 ? PASS : { type: 'penalize', penalties }
