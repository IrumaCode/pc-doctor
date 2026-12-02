import type { BlockReason } from '../model/codes'
import type { PenaltyDraft, Rule, RuleContext } from './types'

export type ChainVerdict =
  | { type: 'proceed'; penalties: PenaltyDraft[] }
  | { type: 'block'; rule: string; reason: BlockReason; details: string[] }
  | { type: 'fail'; rule: string; penalty: PenaltyDraft }

/**
 * Pasa la acción por cada eslabón en orden. Un bloqueo o una falla cortan la
 * cadena y descartan las penalizaciones acumuladas: la acción no ocurrió.
 */
export function runChain(rules: readonly Rule[], ctx: RuleContext): ChainVerdict {
  const penalties: PenaltyDraft[] = []
  for (const rule of rules) {
    const outcome = rule.check(ctx)
    switch (outcome.type) {
      case 'pass':
        break
      case 'penalize':
        penalties.push(...outcome.penalties)
        break
      case 'block':
        return { type: 'block', rule: rule.id, reason: outcome.reason, details: outcome.details ?? [] }
      case 'fail':
        return { type: 'fail', rule: rule.id, penalty: outcome.penalty }
    }
  }
  return { type: 'proceed', penalties }
}
