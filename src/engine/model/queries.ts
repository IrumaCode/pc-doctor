import type { ComponentKind, ComponentState, FanState, MachineState, Screw } from './types'

/** Objetivo de las acciones que actúan sobre el equipo entero. */
export const MACHINE = 'machine'

/** Objetivos fuera del equipo: la toma de corriente y el monitor. */
export const EXTERNAL = ['mains', 'monitor'] as const
export type ExternalTarget = (typeof EXTERNAL)[number]

export type Target =
  | { kind: 'machine' }
  | { kind: 'external'; id: ExternalTarget }
  | { kind: 'component'; component: ComponentState }
  | { kind: 'screw'; id: string; screw: Screw }
  | { kind: 'panel'; id: string }

const isExternal = (target: string): target is ExternalTarget =>
  (EXTERNAL as readonly string[]).includes(target)

export function resolveTarget(machine: MachineState, target: string): Target | null {
  if (target === MACHINE) return { kind: 'machine' }
  if (isExternal(target)) return { kind: 'external', id: target }
  const component = machine.components[target]
  if (component) return { kind: 'component', component }
  const screw = machine.screws[target]
  if (screw) return { kind: 'screw', id: target, screw }
  if (machine.panels[target]) return { kind: 'panel', id: target }
  return null
}

export function componentsOfKind(machine: MachineState, kind: ComponentKind): ComponentState[] {
  return Object.values(machine.components).filter((c) => c.kind === kind)
}

export function batteryConnected(machine: MachineState): boolean {
  return componentsOfKind(machine, 'battery').some((b) => b.installed && b.connected)
}

/** Hay alguna fuente de energía conectada: cable de la toma o batería. */
export function energized(machine: MachineState): boolean {
  return machine.power.mainsConnected || batteryConnected(machine)
}

/** Un cable deja de estorbar al desconectarlo; cualquier otra pieza, al retirarla. */
export function blockerCleared(machine: MachineState, id: string): boolean {
  const blocker = machine.components[id]
  if (!blocker) return true
  return blocker.kind === 'cable' ? !blocker.connected : !blocker.installed
}

export function pendingBlockers(machine: MachineState, component: ComponentState): string[] {
  return component.blockedBy.filter((id) => !blockerCleared(machine, id))
}

export function screwsOf(machine: MachineState, holder: string): [string, Screw][] {
  return Object.entries(machine.screws).filter(([, screw]) => screw.holds === holder)
}

/** Tornillos de una pieza o panel que siguen puestos. */
export function screwsIn(machine: MachineState, holder: string): string[] {
  return screwsOf(machine, holder)
    .filter(([, screw]) => !screw.removed)
    .map(([id]) => id)
}

export function closedPanels(machine: MachineState, panels: readonly string[]): string[] {
  return panels.filter((id) => !machine.panels[id]?.open)
}

/** Paneles que hay que abrir para llegar a lo que sujeta un tornillo. */
export function holderAccess(machine: MachineState, holder: string): string[] {
  return machine.components[holder]?.access ?? []
}

/** Fracción de las vueltas nominales que da un ventilador. */
export function rpmRatio(fan: FanState): number {
  if (fan.header === null || fan.obstructedBy !== null) return 0
  return fan.health
}
