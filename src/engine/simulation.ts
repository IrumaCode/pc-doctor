import type { BlockReason } from './model/codes'
import type { EngineEvent } from './model/events'
import { resolveTarget } from './model/queries'
import type { SimulationState } from './model/scenario'
import { removeFlags } from './model/session'
import type { Action, LogEntry, Verb } from './model/types'
import { STRATEGIES } from './procedures'
import { RULES } from './rules'
import { runChain } from './rules/chain'
import { advanceSteps, checkSuccess } from './scenarios/progress'
import { applyPenalty } from './scoring'

export interface SimulationResult {
  state: SimulationState
  events: EngineEvent[]
}

/** Cambian el hardware: cualquier verificación anterior deja de valer. */
const MODIFYING: ReadonlySet<Verb> = new Set<Verb>([
  'unscrew',
  'screw',
  'open',
  'close',
  'remove',
  'install',
  'reseat',
  'replace',
  'connect',
  'disconnect',
  'reroute',
  'tidy-cables',
  'blow',
  'brush',
  'clean-paste',
  'apply-paste',
])

const VERIFICATIONS = ['post-ok', 'load-test-ok']

function stamp(draft: SimulationState, action: Action, entry: Omit<LogEntry, 'at' | 'verb' | 'target' | 'tool'>) {
  const { session } = draft
  session.startedAt ??= action.at
  session.elapsedMs = action.at - session.startedAt
  session.log.push({ at: action.at, verb: action.verb, target: action.target, tool: action.tool, ...entry })
}

function reject(
  state: SimulationState,
  action: Action,
  reason: BlockReason,
  details: string[] = [],
): SimulationResult {
  const draft = structuredClone(state)
  stamp(draft, action, { outcome: 'blocked', reason })
  return {
    state: draft,
    events: [{ type: 'blocked', reason, target: action.target, details }],
  }
}

/**
 * El motor entero en una función pura: estado y acción entran; estado nuevo y
 * eventos salen. La entrada nunca se modifica y el resultado solo depende de
 * los datos, así que la misma secuencia de acciones da siempre lo mismo.
 */
export function simulate(state: SimulationState, action: Action): SimulationResult {
  if (state.session.status !== 'active') return reject(state, action, 'service-over')

  const target = resolveTarget(state.machine, action.target)
  const verdict = runChain(RULES, { state, action, target })
  if (verdict.type === 'block') return reject(state, action, verdict.reason, verdict.details)

  const draft = structuredClone(state)
  if (verdict.type === 'fail') {
    stamp(draft, action, { outcome: 'done' })
    return { state: draft, events: applyPenalty(draft, verdict.penalty, action.at) }
  }

  const result = STRATEGIES[action.verb](draft, action)
  if (result.blocked) return reject(state, action, result.blocked.reason, result.blocked.details)

  const events: EngineEvent[] = [{ type: 'acted', verb: action.verb, target: action.target }]
  events.push(...result.events)
  for (const penalty of [...verdict.penalties, ...result.penalties]) {
    events.push(...applyPenalty(draft, penalty, action.at))
  }

  draft.session.toolInHand = action.tool
  if (MODIFYING.has(action.verb)) removeFlags(draft.session, ...VERIFICATIONS)
  stamp(draft, action, { outcome: 'done' })

  events.push(...advanceSteps(draft), ...checkSuccess(draft))
  return { state: draft, events }
}
