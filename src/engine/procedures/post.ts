import type { BeepCode, PostWarning } from '../model/bios'
import { batteryConnected, componentsOfKind, rpmRatio } from '../model/queries'
import type { CableRole, MachineState } from '../model/types'

export type PostResult =
  | { result: 'no-power' }
  | { result: 'started'; beep: BeepCode; warnings: PostWarning[] }

/** Ventilador del procesador por debajo de esta fracción de vueltas: aviso. */
const FAN_WARNING_RATIO = 0.5

function cableLoose(machine: MachineState, role: CableRole): boolean {
  return componentsOfKind(machine, 'cable').some((c) => c.role === role && !c.connected)
}

function hasPower(machine: MachineState): boolean {
  const { power } = machine
  if (!power.mainsConnected && !batteryConnected(machine)) return false
  if (power.psuSwitchOn === false) return false
  const psuDead = componentsOfKind(machine, 'psu').some((p) => !p.installed || p.health < 0.5)
  return !psuDead && !cableLoose(machine, 'board-power')
}

function beepCode(machine: MachineState): BeepCode {
  const cpus = componentsOfKind(machine, 'cpu')
  if (cpus.some((c) => !c.installed || !c.seated) || cableLoose(machine, 'cpu-power')) {
    return '5-short'
  }
  const ram = componentsOfKind(machine, 'ram').filter((r) => r.installed)
  if (ram.length === 0 || ram.some((r) => !r.seated)) return '3-long'
  const gpus = componentsOfKind(machine, 'gpu')
  if (gpus.some((g) => !g.installed || !g.seated) || cableLoose(machine, 'gpu-power')) {
    return '1-long-2-short'
  }
  return '1-short'
}

function warnings(machine: MachineState): PostWarning[] {
  const fanTrouble = componentsOfKind(machine, 'cooler').some(
    (c) => c.fan && (rpmRatio(c.fan) < FAN_WARNING_RATIO || c.fan.header !== c.fan.expectedHeader),
  )
  return fanTrouble ? ['cpu-fan-error'] : []
}

/** Autoprueba de encendido del BIOS ficticio. */
export function runPost(machine: MachineState): PostResult {
  if (!hasPower(machine)) return { result: 'no-power' }
  return { result: 'started', beep: beepCode(machine), warnings: warnings(machine) }
}
