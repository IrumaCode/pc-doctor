import type {
  Action,
  ComponentState,
  FanHeader,
  SimulationState,
  ToolId,
  Verb,
} from '../engine'

// Qué acciones ofrece la interfaz para la herramienta en la mano y el objetivo
// elegido. Solo propone: el motor decide si cada una vale.

export interface OfferLabel {
  verb: Verb
  external?: 'mains' | 'monitor'
  on?: boolean
  header?: FanHeader
  part?: 'fan'
  hold?: boolean
}

export interface Offer {
  key: string
  action: Omit<Action, 'at'>
  label: OfferLabel
}

const offer = (
  verb: Verb,
  target: string,
  tool: ToolId | null,
  extra: Pick<Action, 'options'> & { label?: Partial<OfferLabel> } = {},
): Offer => ({
  key: `${verb}:${target}:${JSON.stringify(extra.options ?? {})}`,
  action: { verb, target, tool, options: extra.options },
  label: { verb, ...extra.label },
})

/** Acciones sobre el equipo entero. */
export function machineOffers(sim: SimulationState, tool: ToolId | null): Offer[] {
  const { power } = sim.machine
  const { session } = sim
  const m = 'machine'
  switch (tool) {
    case null: {
      const list: Offer[] = [offer(power.running ? 'shutdown' : 'power-on', m, null)]
      if (power.psuSwitchOn !== null) {
        const on = !power.psuSwitchOn
        list.push(offer('psu-switch', m, null, { options: { on }, label: { on } }))
      }
      list.push(offer(power.mainsConnected ? 'unplug' : 'plug-in', m, null))
      list.push(offer('drain', m, null))
      if (session.esdStrapOn) list.push(offer('remove-strap', m, null))
      // Descartar lo de afuera es parte de diagnosticar una falla.
      if (session.mode === 'corrective') {
        list.push(
          offer('inspect', 'mains', null, { label: { external: 'mains' } }),
          offer('inspect', 'monitor', null, { label: { external: 'monitor' } }),
        )
      }
      return list
    }
    case 'esd-strap':
      return session.esdStrapOn ? [] : [offer('attach-strap', m, tool)]
    case 'software':
      return [offer('record-baseline', m, tool), offer('load-test', m, tool)]
    case 'cable-ties':
      return [offer('tidy-cables', m, tool)]
    default:
      return []
  }
}

const HEADERS: readonly FanHeader[] = ['cpu-fan', 'sys-fan']

function connectorOffers(c: ComponentState, tool: ToolId | null): Offer[] {
  if (!c.connector) return []
  if (c.connected) return [offer('disconnect', c.id, tool)]
  if (c.fan && c.fan.header !== 'internal') {
    return HEADERS.map((header) =>
      offer('connect', c.id, tool, { options: { header }, label: { header } }),
    )
  }
  return [offer('connect', c.id, tool)]
}

function handOffers(c: ComponentState): Offer[] {
  const list: Offer[] = [offer('inspect', c.id, null), ...connectorOffers(c, null)]
  if (c.kind === 'cable') list.push(offer('reroute', c.id, null))
  if (c.kind === 'cable') return list
  if (c.installed) {
    if (c.kind === 'ram' || c.kind === 'gpu') list.push(offer('reseat', c.id, null))
    if (c.fan && c.fan.header !== 'internal' && !c.connected) {
      list.push(offer('replace', c.id, null, { options: { part: 'fan' }, label: { part: 'fan' } }))
    }
    list.push(offer('remove', c.id, null))
  } else {
    list.push(offer('install', c.id, null), offer('replace', c.id, null))
  }
  return list
}

/** Acciones sobre una pieza o un panel con la herramienta dada. */
export function targetOffers(
  sim: SimulationState,
  target: string,
  tool: ToolId | null,
  holdBlades: boolean,
): Offer[] {
  const panel = sim.machine.panels[target]
  if (panel) return tool === null ? [offer(panel.open ? 'close' : 'open', target, null)] : []

  const c = sim.machine.components[target]
  if (!c) return []
  switch (tool) {
    case null:
      return handOffers(c)
    case 'compressed-air': {
      const hold = c.fan ? holdBlades : undefined
      return [
        offer('blow', c.id, tool, {
          options: hold ? { holdBlades: true } : undefined,
          label: { hold },
        }),
      ]
    }
    case 'brush':
      return [offer('brush', c.id, tool)]
    case 'isopropyl':
      return c.thermalPaste ? [offer('clean-paste', c.id, tool)] : []
    case 'thermal-paste':
      return c.thermalPaste ? [offer('apply-paste', c.id, tool)] : []
    case 'multimeter':
    case 'psu-tester':
      return c.kind === 'psu' ? [offer('measure', c.id, tool)] : []
    case 'software':
      return c.smart ? [offer('read-smart', c.id, tool), offer('backup', c.id, tool)] : []
    case 'plastic-pick':
      return connectorOffers(c, tool)
    case 'cable-ties':
      return c.kind === 'cable' ? [offer('reroute', c.id, tool)] : []
    default:
      return []
  }
}

/** Declarar la causa de la falla. No depende de la herramienta en la mano. */
export function diagnoseAction(cause: string): Omit<Action, 'at'> {
  return { verb: 'diagnose', target: 'machine', tool: null, options: { cause } }
}

export interface ScrewOffer extends Offer {
  /** Número del tornillo dentro de su pieza, desde 1. */
  index: number
  removed: boolean
}

/** Tornillos de una pieza o panel, con la acción que admite cada uno. */
export function screwOffers(
  sim: SimulationState,
  holder: string,
  tool: ToolId | null,
): ScrewOffer[] {
  return Object.entries(sim.machine.screws)
    .filter(([, s]) => s.holds === holder)
    .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
    .flatMap(([id, screw], i) => {
      const usable = tool === 'screwdriver' || (tool === null && screw.thumb)
      if (!usable) return []
      const verb: Verb = screw.removed ? 'screw' : 'unscrew'
      return [{ ...offer(verb, id, tool), index: i + 1, removed: screw.removed }]
    })
}

/** La herramienta en la mano sirve para los tornillos de la pieza. */
export function screwToolFits(sim: SimulationState, screwId: string, tool: ToolId | null): boolean {
  const screw = sim.machine.screws[screwId]
  return screw !== undefined && (tool === 'screwdriver' || (tool === null && screw.thumb))
}
