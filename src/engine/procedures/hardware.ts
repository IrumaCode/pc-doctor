import { energized } from '../model/queries'
import { addFlag, hasFlag, removeFlags } from '../model/session'
import { ONCE_ENERGIZED } from '../rules'
import type { PenaltyDraft } from '../rules/types'
import { componentOf, ok, refuse, type Strategy } from './types'

export const unscrew: Strategy = (draft, action) => {
  const screw = draft.machine.screws[action.target]
  if (!screw) return refuse('invalid-target')
  if (screw.removed) return refuse('already-removed')
  screw.removed = true
  draft.session.mat.push({ origin: action.target, lengthMm: screw.lengthMm })
  return ok()
}

export const screw: Strategy = (draft, action) => {
  const { machine, session } = draft
  const hole = machine.screws[action.target]
  if (!hole) return refuse('invalid-target')
  if (!hole.removed) return refuse('already-in')
  const from = action.options?.from ?? action.target
  const index = session.mat.findIndex((s) => s.origin === from)
  if (index < 0) return refuse('not-on-mat', [from])
  const holder = machine.components[hole.holds]
  if (holder && !holder.installed) return refuse('part-missing', [hole.holds])
  if (machine.panels[hole.holds]?.open) return refuse('panel-open', [hole.holds])
  session.mat.splice(index, 1)
  hole.removed = false
  return ok()
}

export const open: Strategy = (draft, action) => {
  const panel = draft.machine.panels[action.target]
  if (!panel) return refuse('invalid-target')
  if (panel.open) return refuse('already-open')
  panel.open = true
  return ok()
}

export const close: Strategy = (draft, action) => {
  const panel = draft.machine.panels[action.target]
  if (!panel) return refuse('invalid-target')
  if (!panel.open) return refuse('already-closed')
  panel.open = false
  return ok()
}

export const remove: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  if (!c.installed) return refuse('already-removed')
  c.installed = false
  c.seated = false
  return ok()
}

export const install: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  if (c.installed) return refuse('already-installed')
  c.installed = true
  c.seated = true
  return ok()
}

export const reseat: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  if (!c.installed) return refuse('not-installed')
  c.seated = true
  addFlag(draft.session, `reseated:${c.id}`)
  return ok()
}

export const replace: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  const { session } = draft

  if (action.options?.part === 'fan') {
    if (!c.fan || c.fan.header === 'internal') return refuse('no-fan')
    if (c.connected) return refuse('disconnect-first')
    c.fan.health = 1
    addFlag(session, `replaced:${c.id}:fan`)
    return ok()
  }

  if (c.installed) return refuse('remove-first')
  const penalties: PenaltyDraft[] = []
  if (c.smart && !hasFlag(session, 'data-backed-up')) {
    penalties.push({ code: 'data-lost', severity: 'major', target: c.id })
  }
  c.health = 1
  c.dust = 0
  c.swollen = false
  if (c.smart) c.smart = { reallocatedSectors: 0, pendingSectors: 0 }
  if (c.fan) c.fan.health = 1
  addFlag(session, `replaced:${c.id}`)
  return ok([], penalties)
}

export const connect: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  if (!c.connector) return refuse('no-connector')
  if (!c.installed) return refuse('not-installed')
  if (c.connected) return refuse('already-connected')
  c.connected = true
  if (c.fan && c.fan.header !== 'internal') c.fan.header = action.options?.header ?? c.fan.expectedHeader
  return ok()
}

export const disconnect: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  if (!c.connector) return refuse('no-connector')
  if (!c.connected) return refuse('already-disconnected')
  c.connected = false
  if (c.fan && c.fan.header !== 'internal') c.fan.header = null
  if (!energized(draft.machine)) removeFlags(draft.session, ONCE_ENERGIZED)
  return ok()
}

/** Apartar un cable que roza las aspas de un ventilador. */
export const reroute: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  if (c.kind !== 'cable') return refuse('not-a-cable')
  for (const other of Object.values(draft.machine.components)) {
    if (other.fan?.obstructedBy === c.id) other.fan.obstructedBy = null
  }
  addFlag(draft.session, `rerouted:${c.id}`)
  return ok()
}

/** Ordenar todo el cableado con amarras: de paso libera cualquier ventilador. */
export const tidyCables: Strategy = (draft) => {
  for (const c of Object.values(draft.machine.components)) {
    if (c.fan) c.fan.obstructedBy = null
  }
  addFlag(draft.session, 'cables-tidied')
  return ok()
}
