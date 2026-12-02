import type { ComponentKind, ComponentState, MachineState, Screw } from '../../model/types'

// PC de escritorio ATX sano y con polvo normal. Los ids coinciden con los de
// la escena (`scene/catalog.ts`); una prueba del lado de la escena lo vigila.

export const SIDE_PANEL = 'side-panel'
const INSIDE = [SIDE_PANEL]
const BASE_DUST = 0.15

function part(id: string, kind: ComponentKind, extra: Partial<ComponentState> = {}): ComponentState {
  return {
    id,
    kind,
    installed: true,
    seated: true,
    connector: false,
    connected: true,
    dust: 0,
    health: 1,
    soldered: false,
    swollen: false,
    blockedBy: [],
    access: INSIDE,
    exterior: false,
    ...extra,
  }
}

/** Orden de apriete en cruz para cuatro tornillos en las esquinas. */
const CROSS = [1, 3, 2, 4]

interface ScrewSpec {
  lengthMm: number
  interior: boolean
  thumb?: boolean
  cross?: boolean
}

function screwSet(holder: string, count: number, spec: ScrewSpec): Record<string, Screw> {
  return Object.fromEntries(
    Array.from({ length: count }, (_, i) => [
      `${holder}-${i + 1}`,
      {
        holds: holder,
        removed: false,
        lengthMm: spec.lengthMm,
        interior: spec.interior,
        thumb: spec.thumb ?? false,
        cross: spec.cross ? (CROSS[i] ?? null) : null,
        damages: null,
      },
    ]),
  )
}

export function createDesktop(): MachineState {
  const components: ComponentState[] = [
    part('motherboard', 'board', {
      blockedBy: [
        'cable-pcie',
        'cable-atx',
        'cable-eps',
        'cable-sata',
        'gpu',
        'cooler',
        'ram-a',
        'ram-b',
      ],
    }),
    part('cpu', 'cpu', {
      blockedBy: ['cooler'],
      heat: { baseC: 40, cooledBy: 'cooler' },
      thermalPaste: { quality: 1 },
    }),
    part('cooler', 'cooler', {
      connector: true,
      dust: BASE_DUST,
      fan: { health: 1, header: 'cpu-fan', expectedHeader: 'cpu-fan', obstructedBy: null },
    }),
    part('ram-a', 'ram'),
    part('ram-b', 'ram'),
    part('gpu', 'gpu', {
      dust: BASE_DUST,
      blockedBy: ['cable-pcie'],
      heat: { baseC: 48, cooledBy: 'gpu' },
      fan: { health: 1, header: 'internal', expectedHeader: 'internal', obstructedBy: null },
    }),
    part('psu', 'psu', {
      dust: BASE_DUST,
      exterior: true,
      blockedBy: ['cable-pcie', 'cable-atx', 'cable-eps'],
    }),
    part('m2', 'storage', {
      blockedBy: ['gpu'],
      smart: { reallocatedSectors: 0, pendingSectors: 0 },
    }),
    part('hdd', 'storage', {
      blockedBy: ['cable-sata'],
      smart: { reallocatedSectors: 0, pendingSectors: 0 },
    }),
    part('fan-front', 'fan', {
      connector: true,
      dust: BASE_DUST,
      fan: { health: 1, header: 'sys-fan', expectedHeader: 'sys-fan', obstructedBy: null },
    }),
    part('fan-rear', 'fan', {
      connector: true,
      dust: BASE_DUST,
      fan: { health: 1, header: 'sys-fan', expectedHeader: 'sys-fan', obstructedBy: null },
    }),
    part('front-filter', 'filter', { dust: BASE_DUST, access: [], exterior: true }),
    part('top-filter', 'filter', { dust: BASE_DUST, access: [], exterior: true }),
    part('cable-atx', 'cable', { connector: true, role: 'board-power' }),
    part('cable-eps', 'cable', { connector: true, role: 'cpu-power' }),
    part('cable-pcie', 'cable', { connector: true, role: 'gpu-power' }),
    part('cable-sata', 'cable', { connector: true, role: 'data' }),
  ]

  return {
    type: 'desktop',
    power: { mainsConnected: true, psuSwitchOn: true, running: true, residualCharge: true },
    panels: { [SIDE_PANEL]: { open: false } },
    screws: {
      ...screwSet(SIDE_PANEL, 2, { lengthMm: 6, interior: false, thumb: true }),
      ...screwSet('cooler', 4, { lengthMm: 8, interior: true, cross: true }),
      ...screwSet('gpu', 1, { lengthMm: 6, interior: true }),
      ...screwSet('psu', 4, { lengthMm: 6, interior: false }),
      ...screwSet('m2', 1, { lengthMm: 3, interior: true }),
      ...screwSet('hdd', 2, { lengthMm: 6, interior: true }),
      ...screwSet('fan-front', 4, { lengthMm: 10, interior: false }),
      ...screwSet('fan-rear', 4, { lengthMm: 10, interior: false }),
      ...screwSet('motherboard', 9, { lengthMm: 6, interior: true }),
    },
    components: Object.fromEntries(components.map((c) => [c.id, c])),
  }
}
