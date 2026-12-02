import type { SensorReading } from '../thermal'
import type { BeepCode, PostWarning } from './bios'
import type { BlockReason, Finding, PenaltyCode } from './codes'
import type { Severity, Verb } from './types'

export type { Finding }

export type Reading =
  | { kind: 'temps'; sensors: SensorReading[]; artifacts: boolean; shutdown: boolean }
  | { kind: 'post'; result: 'no-power' | 'started'; beep: BeepCode | null; warnings: PostWarning[] }
  | {
      kind: 'rails'
      volts: { v12: number; v5: number; v3_3: number }
      withinTolerance: boolean
    }
  | {
      kind: 'smart'
      target: string
      reallocatedSectors: number
      pendingSectors: number
      verdict: 'healthy' | 'failing'
    }
  | { kind: 'inspection'; target: string; findings: Finding[] }

export type EngineEvent =
  | { type: 'acted'; verb: Verb; target: string }
  | { type: 'blocked'; reason: BlockReason; target: string; details: string[] }
  | { type: 'penalty'; code: PenaltyCode; severity: Severity; points: number; target: string }
  | { type: 'damaged'; target: string; health: number }
  | { type: 'reading'; reading: Reading }
  | { type: 'dust-cleared'; target: string; dust: number }
  | { type: 'step-done'; step: string }
  | { type: 'diagnosed'; cause: string; correct: boolean }
  | { type: 'service-complete'; score: number }
  | { type: 'service-failed'; code: PenaltyCode }
