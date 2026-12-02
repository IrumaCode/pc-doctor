import type { Messages } from '../i18n'
import type { Offer } from './offers'

// Cómo se nombran en pantalla las acciones y los objetivos del motor.

export function offerLabel(m: Messages, offer: Offer): string {
  const a = m.service.actions
  const { verb, on, header, part, hold, external } = offer.label
  if (external) return a.inspectExternal[external]
  if (verb === 'psu-switch' && on !== undefined) return on ? a.switchOn : a.switchOff
  if (verb === 'blow' && hold) return a.blowHolding
  if (verb === 'connect' && header && header !== 'internal') return a.connectTo[header]
  if (verb === 'replace' && part === 'fan') return a.replaceFan
  return a.verbs[verb]
}

/** Nombre legible de una pieza, panel o tornillo del motor. */
export function targetName(m: Messages, id: string): string {
  if (id in m.parts) return m.parts[id as keyof Messages['parts']].name
  const screw = /^(.+)-(\d+)$/.exec(id)
  if (screw?.[1] && screw[2] && screw[1] in m.parts) {
    return `${m.parts[screw[1] as keyof Messages['parts']].name}, ${m.service.screws.screw(Number(screw[2])).toLowerCase()}`
  }
  if (id === 'machine') return m.service.machine.name
  return id
}

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}
