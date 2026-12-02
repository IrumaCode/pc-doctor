import type { SimulationState } from '../model/scenario'
import type {
  MachineType,
  Penalty,
  ServiceMode,
  ServiceStatus,
  Temps,
  Verb,
} from '../model/types'

/** Verbos que se anotan como trabajo realizado en la orden de servicio. */
const WORK: ReadonlySet<Verb> = new Set<Verb>([
  'blow',
  'brush',
  'clean-paste',
  'apply-paste',
  'reseat',
  'replace',
  'reroute',
  'tidy-cables',
  'backup',
])

export interface ServiceReport {
  scenarioId: string
  machineType: MachineType
  mode: ServiceMode
  status: ServiceStatus
  symptom: string
  diagnosis: string | null
  /** Veces que se declaró una causa, contando las equivocadas. */
  diagnosisAttempts: number
  work: { verb: Verb; target: string }[]
  observations: Penalty[]
  elapsedMs: number
  score: number
  temps: { before: Temps | null; after: Temps | null }
}

/** Datos de la orden de servicio final. La interfaz solo los dibuja. */
export function buildReport(state: SimulationState): ServiceReport {
  const { scenario, session } = state
  const seen = new Set<string>()
  const work = session.log
    .filter((entry) => entry.outcome === 'done' && WORK.has(entry.verb))
    .map(({ verb, target }) => ({ verb, target }))
    .filter(({ verb, target }) => {
      const key = `${verb}:${target}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

  return {
    scenarioId: scenario.id,
    machineType: scenario.machineType,
    mode: scenario.mode,
    status: session.status,
    symptom: scenario.symptom,
    diagnosis: session.diagnosis,
    diagnosisAttempts: session.log.filter((e) => e.verb === 'diagnose' && e.outcome === 'done').length,
    work,
    observations: [...session.penalties],
    elapsedMs: session.elapsedMs,
    score: session.score,
    temps: { before: session.tempsBefore, after: session.tempsAfter },
  }
}
