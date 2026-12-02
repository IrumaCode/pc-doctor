import { addFlag, hasFlag, removeFlags, round } from '../model/session'
import type { PenaltyDraft } from '../rules/types'
import { componentOf, ok, refuse, type Strategy } from './types'

/** Fracción del polvo que queda después de cada pasada. */
export const BLOW_KEEPS = 0.15
export const BRUSH_KEEPS = 0.4
/** Calidad de la pasta puesta encima de la vieja sin limpiar. */
export const PASTE_OVER_OLD = 0.7

export const blow: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  const penalties: PenaltyDraft[] = []
  // Un ventilador que gira suelto con aire a presión genera voltaje y se pasa de vueltas.
  if (c.fan && !action.options?.holdBlades) {
    penalties.push({ code: 'fan-spun', severity: 'minor', target: c.id })
  }
  c.dust = round(c.dust * BLOW_KEEPS)
  return ok([{ type: 'dust-cleared', target: c.id, dust: c.dust }], penalties)
}

export const brush: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  c.dust = round(c.dust * BRUSH_KEEPS)
  return ok([{ type: 'dust-cleared', target: c.id, dust: c.dust }])
}

export const cleanPaste: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  if (!c.thermalPaste) return refuse('no-paste')
  c.thermalPaste.quality = 0
  addFlag(draft.session, `paste-cleaned:${c.id}`)
  return ok()
}

export const applyPaste: Strategy = (draft, action) => {
  const c = componentOf(draft, action)
  if (!c.thermalPaste) return refuse('no-paste')
  const cleaned = `paste-cleaned:${c.id}`
  if (hasFlag(draft.session, cleaned)) {
    c.thermalPaste.quality = 1
    removeFlags(draft.session, cleaned)
    return ok()
  }
  c.thermalPaste.quality = PASTE_OVER_OLD
  return ok([], [{ code: 'paste-over-old', severity: 'minor', target: c.id }])
}
