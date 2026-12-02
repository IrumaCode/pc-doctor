// Motor de simulación: TypeScript puro, sin React, three ni DOM.
// La escena y la interfaz solo llaman a `simulate` y reproducen sus eventos.

export { simulate, type SimulationResult } from './simulation'
export { createScenario, createSimulation, listScenarios } from './scenarios/factory'
export { buildReport, type ServiceReport } from './scoring/report'
export { POINTS, START_SCORE } from './scoring'
export {
  AMBIENT_C,
  LOAD,
  LOAD_OK_MAX_C,
  SHUTDOWN_C,
  THROTTLE_C,
  readSensors,
  type SensorReading,
  type ThermalStatus,
} from './thermal'
export { BEEP_CODES, type BeepCode, type PostWarning } from './model/bios'
export {
  BLOCK_REASONS,
  CAUSES,
  EVIDENCE,
  FINDINGS,
  PENALTY_CODES,
  type BlockReason,
  type CauseId,
  type EvidenceId,
  type Finding,
  type PenaltyCode,
} from './model/codes'
export { runPost, type PostResult } from './procedures/post'
export type { EngineEvent, Reading } from './model/events'
export type * from './model/scenario'
export * from './model/types'
