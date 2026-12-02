import type { EngineEvent } from '../model/events'
import type { SimulationState } from '../model/scenario'
import { addFlag, round } from '../model/session'
import type { Severity } from '../model/types'
import type { PenaltyDraft } from '../rules/types'

export const START_SCORE = 100

export const POINTS: Readonly<Record<Severity, number>> = {
  minor: 5,
  major: 20,
  cost: 10,
  fatal: START_SCORE,
}

/** Descuenta la penalización, deja el daño en la pieza y, si es fatal, cierra el servicio. */
export function applyPenalty(draft: SimulationState, penalty: PenaltyDraft, at: number): EngineEvent[] {
  const { session, machine } = draft
  const points = POINTS[penalty.severity]
  session.score = Math.max(0, session.score - points)
  session.penalties.push({
    code: penalty.code,
    severity: penalty.severity,
    points,
    target: penalty.target,
    at,
  })
  if (penalty.once) addFlag(session, penalty.once)

  const events: EngineEvent[] = [
    { type: 'penalty', code: penalty.code, severity: penalty.severity, points, target: penalty.target },
  ]
  const damaged = penalty.damage && machine.components[penalty.damage.id]
  if (penalty.damage && damaged) {
    damaged.health = Math.max(0, round(damaged.health - penalty.damage.amount))
    events.push({ type: 'damaged', target: damaged.id, health: damaged.health })
  }
  if (penalty.severity === 'fatal') {
    session.status = 'failed'
    events.push({ type: 'service-failed', code: penalty.code })
  }
  return events
}
