import { batteryConnected, energized } from '../model/queries'
import { addEvidence, addFlag, removeFlags } from '../model/session'
import { ONCE_ENERGIZED } from '../rules'
import type { PenaltyDraft } from '../rules/types'
import { runPost } from './post'
import { ok, refuse, type Strategy } from './types'

const hardPowerOff = (): PenaltyDraft => ({
  code: 'hard-power-off',
  severity: 'minor',
  target: 'machine',
})

export const shutdown: Strategy = (draft) => {
  const { power } = draft.machine
  if (!power.running) return refuse('already-off')
  power.running = false
  return ok()
}

export const powerOn: Strategy = (draft) => {
  const { machine, session } = draft
  if (machine.power.running) return refuse('already-on')
  const post = runPost(machine)
  if (post.result === 'no-power') {
    return ok([{ type: 'reading', reading: { kind: 'post', result: 'no-power', beep: null, warnings: [] } }])
  }
  machine.power.running = true
  machine.power.residualCharge = true
  if (post.beep !== '1-short') addEvidence(session, 'beep-code')
  if (post.warnings.length > 0) addEvidence(session, 'fan-warning')
  if (post.beep === '1-short' && post.warnings.length === 0) addFlag(session, 'post-ok')
  return ok([{ type: 'reading', reading: { kind: 'post', ...post } }])
}

export const psuSwitch: Strategy = (draft, action) => {
  const { power } = draft.machine
  if (power.psuSwitchOn === null) return refuse('no-psu-switch')
  const on = action.options?.on ?? !power.psuSwitchOn
  if (on === power.psuSwitchOn) return refuse(on ? 'already-on' : 'already-off')
  power.psuSwitchOn = on
  if (on) power.residualCharge = true
  if (!on && power.running) {
    power.running = false
    return ok([], [hardPowerOff()])
  }
  return ok()
}

export const unplug: Strategy = (draft) => {
  const { machine, session } = draft
  const { power } = machine
  if (!power.mainsConnected) return refuse('already-unplugged')
  power.mainsConnected = false
  if (!energized(machine)) removeFlags(session, ONCE_ENERGIZED)
  if (power.running && !batteryConnected(machine)) {
    power.running = false
    return ok([], [hardPowerOff()])
  }
  return ok()
}

export const plugIn: Strategy = (draft) => {
  const { power } = draft.machine
  if (power.mainsConnected) return refuse('already-plugged')
  power.mainsConnected = true
  power.residualCharge = true
  return ok()
}

/** Pulsar encendido sin energía conectada descarga los condensadores. */
export const drain: Strategy = (draft) => {
  const { machine } = draft
  if (energized(machine)) return refuse('unplug-first')
  machine.power.residualCharge = false
  return ok()
}

export const attachStrap: Strategy = (draft) => {
  if (draft.session.esdStrapOn) return refuse('strap-on')
  draft.session.esdStrapOn = true
  return ok()
}

export const removeStrap: Strategy = (draft) => {
  if (!draft.session.esdStrapOn) return refuse('strap-off')
  draft.session.esdStrapOn = false
  return ok()
}
