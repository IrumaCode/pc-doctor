import type { EngineEvent, Finding } from '../model/events'
import { addEvidence, addFlag, recordTemps } from '../model/session'
import type { ComponentState } from '../model/types'
import { LOAD, loadTestPassed, readSensors, toTemps } from '../thermal'
import { componentOf, ok, refuse, type Strategy } from './types'

/** Voltajes nominales de una fuente sana y tolerancia ATX. */
export const RAILS = { v12: 12.1, v5: 5.05, v3_3: 3.32 } as const
const NOMINAL = { v12: 12, v5: 5, v3_3: 3.3 } as const
const TOLERANCE = 0.05

/** Por encima de esto, el disco está fallando. */
const REALLOCATED_LIMIT = 50

function smartEvent(c: ComponentState): EngineEvent {
  const smart = c.smart ?? { reallocatedSectors: 0, pendingSectors: 0 }
  const failing = smart.reallocatedSectors > REALLOCATED_LIMIT || smart.pendingSectors > 0
  return {
    type: 'reading',
    reading: {
      kind: 'smart',
      target: c.id,
      ...smart,
      verdict: failing ? 'failing' : 'healthy',
    },
  }
}

/** Temperaturas y SMART de partida, antes de tocar nada. */
export const recordBaseline: Strategy = (draft) => {
  const { machine, session } = draft
  if (!machine.power.running) return refuse('machine-off')
  const sensors = readSensors(machine, LOAD.full)
  recordTemps(session, toTemps(sensors))
  addFlag(session, 'baseline-recorded')
  const storage = Object.values(machine.components).filter((c) => c.smart && c.installed)
  return ok([
    { type: 'reading', reading: { kind: 'temps', sensors, artifacts: false, shutdown: false } },
    ...storage.map(smartEvent),
  ])
}

/** Prueba de estrés: si algo pasa del límite, el equipo se apaga para protegerse. */
export const loadTest: Strategy = (draft) => {
  const { machine, session } = draft
  if (!machine.power.running) return refuse('machine-off')
  const sensors = readSensors(machine, LOAD.full)
  const shutdown = sensors.some((s) => s.status === 'shutdown')
  const artifacts = sensors.some(
    (s) => machine.components[s.id]?.kind === 'gpu' && s.status !== 'normal',
  )
  if (shutdown) machine.power.running = false
  if (loadTestPassed(sensors)) addFlag(session, 'load-test-ok')
  recordTemps(session, toTemps(sensors))
  addEvidence(session, 'load-temps')
  return ok([{ type: 'reading', reading: { kind: 'temps', sensors, artifacts, shutdown } }])
}

function findings(c: ComponentState): Finding[] {
  if (!c.installed) return ['removed']
  const found: Finding[] = []
  if (c.dust > 0.3) found.push('dusty')
  if (!c.seated) found.push('unseated')
  if (c.connector && !c.connected) found.push('disconnected')
  if (c.fan?.obstructedBy) found.push('fan-obstructed')
  if (c.fan && c.fan.health < 0.5) found.push('fan-worn')
  if (c.swollen) found.push('swollen')
  return found.length > 0 ? found : ['looks-fine']
}

export const inspect: Strategy = (draft, action) => {
  const { session } = draft
  addFlag(session, 'inspected')
  if (action.target === 'mains' || action.target === 'monitor') {
    addEvidence(session, `${action.target}-ok`)
    const finding: Finding = action.target === 'mains' ? 'outlet-ok' : 'monitor-ok'
    return ok([
      { type: 'reading', reading: { kind: 'inspection', target: action.target, findings: [finding] } },
    ])
  }
  const c = componentOf(draft, action)
  addEvidence(session, `inspected:${c.id}`)
  return ok([
    { type: 'reading', reading: { kind: 'inspection', target: c.id, findings: findings(c) } },
  ])
}

/** Voltajes de la fuente con el multímetro o el probador. */
export const measure: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  const { power } = draft.machine
  if (c.kind !== 'psu') return refuse('not-measurable')
  if (!power.mainsConnected || power.psuSwitchOn === false) return refuse('needs-power')
  const alive = c.installed && c.health >= 0.5
  const volts = alive ? { ...RAILS } : { v12: 0, v5: 0, v3_3: 0 }
  const withinTolerance = (Object.keys(NOMINAL) as (keyof typeof NOMINAL)[]).every(
    (rail) => Math.abs(volts[rail] - NOMINAL[rail]) <= NOMINAL[rail] * TOLERANCE,
  )
  addEvidence(draft.session, 'psu-rails')
  return ok([{ type: 'reading', reading: { kind: 'rails', volts, withinTolerance } }])
}

export const readSmart: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  if (!c.smart) return refuse('no-smart')
  if (!draft.machine.power.running) return refuse('machine-off')
  addEvidence(draft.session, 'smart')
  return ok([smartEvent(c)])
}

/** Respaldo y clonado de los datos antes de cambiar un disco. */
export const backup: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  if (!c.smart) return refuse('no-smart')
  if (!draft.machine.power.running) return refuse('machine-off')
  if (c.health < 0.1) return refuse('unreadable')
  addFlag(draft.session, 'data-backed-up')
  return ok()
}

/** Declarar la causa raíz. Equivocarse cuesta; adivinar sin pruebas, menos. */
export const diagnose: Strategy = (draft, action) => {
  const { scenario, session } = draft
  const cause = action.options?.cause
  if (!cause) return refuse('no-cause')
  if (!scenario.diagnosis) return refuse('nothing-to-diagnose')
  if (session.diagnosis !== null) return refuse('already-diagnosed')

  const correct = cause === scenario.diagnosis.cause
  const event: EngineEvent = { type: 'diagnosed', cause, correct }
  if (!correct) {
    return ok([event], [{ code: 'wrong-diagnosis', severity: 'cost', target: cause }])
  }
  session.diagnosis = cause
  const missing = scenario.diagnosis.evidence.filter((e) => !session.evidence.includes(e))
  return ok(
    [event],
    missing.length > 0 ? [{ code: 'guess', severity: 'minor', target: cause }] : [],
  )
}
