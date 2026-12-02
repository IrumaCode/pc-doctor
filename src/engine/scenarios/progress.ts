import type { EngineEvent } from '../model/events'
import { screwsIn } from '../model/queries'
import type { Check, SimulationState } from '../model/scenario'
import type { Action, ComponentState } from '../model/types'

function level(c: ComponentState, field: Extract<Check, { type: 'level' }>['field']): number {
  switch (field) {
    case 'dust':
      return c.dust
    case 'health':
      return c.health
    case 'paste':
      return c.thermalPaste?.quality ?? 0
    case 'fan-health':
      return c.fan?.health ?? 0
  }
}

export function evaluateCheck(state: SimulationState, check: Check): boolean {
  const { machine, session, scenario } = state
  switch (check.type) {
    case 'flag':
      return session.flags.includes(check.flag)
    case 'component': {
      const c = machine.components[check.id]
      return c !== undefined && c[check.field] === check.equals
    }
    case 'level': {
      const c = machine.components[check.id]
      if (!c) return false
      const value = level(c, check.field)
      return value <= (check.atMost ?? Infinity) && value >= (check.atLeast ?? -Infinity)
    }
    case 'fan': {
      const fan = machine.components[check.id]?.fan
      if (!fan) return false
      const headerOk = check.header === undefined || fan.header === check.header
      const flowOk = !check.unobstructed || fan.obstructedBy === null
      return headerOk && flowOk
    }
    case 'power':
      return machine.power[check.field] === check.equals
    case 'strap':
      return session.esdStrapOn === check.equals
    case 'panel':
      return machine.panels[check.id]?.open === check.open
    case 'screws-in':
      return screwsIn(machine, check.holder).length === Object.values(machine.screws).filter(
        (s) => s.holds === check.holder,
      ).length
    case 'diagnosis':
      return session.diagnosis === check.cause
    case 'steps-done':
      return scenario.steps.every((step) => session.stepsDone.includes(step.id))
  }
}

export const allPass = (state: SimulationState, checks: readonly Check[]): boolean =>
  checks.every((check) => evaluateCheck(state, check))

/** Índice del primer paso pendiente al que pertenece la acción, o -1. */
export function matchingStep(state: SimulationState, action: Action): number {
  const { scenario, session } = state
  return scenario.steps.findIndex(
    (step) =>
      !session.stepsDone.includes(step.id) &&
      step.matches.some(
        (p) => p.verb === action.verb && (!p.targets || p.targets.includes(action.target)),
      ),
  )
}

/** Marca, en orden, los pasos que ya se cumplen. Se detiene en el primero pendiente. */
export function advanceSteps(draft: SimulationState): EngineEvent[] {
  const events: EngineEvent[] = []
  for (const step of draft.scenario.steps) {
    if (draft.session.stepsDone.includes(step.id)) continue
    if (!allPass(draft, step.done)) break
    draft.session.stepsDone.push(step.id)
    events.push({ type: 'step-done', step: step.id })
  }
  return events
}

export function checkSuccess(draft: SimulationState): EngineEvent[] {
  const { session, scenario } = draft
  if (session.status !== 'active' || !allPass(draft, scenario.success)) return []
  session.status = 'complete'
  return [{ type: 'service-complete', score: session.score }]
}
