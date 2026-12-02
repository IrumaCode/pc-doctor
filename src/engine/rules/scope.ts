import type { Verb } from '../model/types'
import type { RuleContext } from './types'

/** Acciones en las que la mano toca el interior del equipo. */
const HANDS_ON: ReadonlySet<Verb> = new Set<Verb>([
  'remove',
  'install',
  'reseat',
  'replace',
  'connect',
  'disconnect',
  'clean-paste',
  'apply-paste',
  'brush',
  'reroute',
  'tidy-cables',
  'unscrew',
  'screw',
])

/** Trabajo dentro del equipo: lo de arriba más soplar, que no toca pero sí entra. */
const INSIDE_WORK: ReadonlySet<Verb> = new Set<Verb>([...HANDS_ON, 'blow'])

/** La acción ocurre dentro del equipo, no en su exterior. */
export function isInsideWork({ action, target }: RuleContext): boolean {
  if (!INSIDE_WORK.has(action.verb) || !target) return false
  switch (target.kind) {
    case 'machine':
      return action.verb === 'tidy-cables'
    case 'screw':
      return target.screw.interior
    case 'component': {
      const fromOutside = (action.verb === 'blow' || action.verb === 'brush') && target.component.exterior
      return !fromOutside && target.component.access.length > 0
    }
    default:
      return false
  }
}

/** Además de entrar, la mano toca piezas: aquí cuenta la descarga electrostática. */
export function isHandsOn(ctx: RuleContext): boolean {
  return HANDS_ON.has(ctx.action.verb) && isInsideWork(ctx)
}
