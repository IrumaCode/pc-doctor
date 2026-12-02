import type { SessionState, Temps } from './types'

export function hasFlag(session: SessionState, flag: string): boolean {
  return session.flags.includes(flag)
}

export function addFlag(session: SessionState, flag: string): void {
  if (!session.flags.includes(flag)) session.flags.push(flag)
}

export function removeFlags(session: SessionState, ...flags: string[]): void {
  session.flags = session.flags.filter((flag) => !flags.includes(flag))
}

export function addEvidence(session: SessionState, evidence: string): void {
  if (!session.evidence.includes(evidence)) session.evidence.push(evidence)
}

/** La primera medición queda como "antes" y la última como "después". */
export function recordTemps(session: SessionState, temps: Temps): void {
  session.tempsBefore ??= temps
  session.tempsAfter = temps
}

export const round = (value: number, decimals = 3): number => {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}
