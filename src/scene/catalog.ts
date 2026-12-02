// Catálogo de vista del equipo de escritorio: dónde está cada pieza, por qué
// eje sale y qué hay que retirar antes para verla. Son datos de presentación;
// las reglas de validación viven en el motor (fase 3).
//
// Sistema de coordenadas del gabinete, en metros:
//   x: del lado de la bandeja de la placa (-) al lado que se abre (+)
//   y: del piso del gabinete (0) al techo (0.45)
//   z: del frente (-) a la parte trasera (+)

export type Vec3 = readonly [number, number, number]

/** En orden de retiro: la primera pieza de la lista es la primera que sale. */
export const PART_IDS = [
  'side-panel',
  'front-filter',
  'top-filter',
  'cable-pcie',
  'cable-atx',
  'cable-eps',
  'cable-sata',
  'gpu',
  'cooler',
  'ram-a',
  'ram-b',
  'cpu',
  'm2',
  'hdd',
  'fan-front',
  'fan-rear',
  'psu',
  'motherboard',
  'chassis',
] as const

export type PartId = (typeof PART_IDS)[number]

export interface PartSpec {
  id: PartId
  /** Centro de la pieza armada: ancla de la etiqueta y del enfoque de cámara. */
  home: Vec3
  /** Eje real de extracción, unitario. */
  axis: Vec3
  /** Distancia que recorre en la vista explosionada. Cero: no se mueve. */
  travel: number
  /** Radio aproximado, para encuadrar la cámara. */
  radius: number
  /** Desplazamiento de la etiqueta respecto a `home`. */
  label: Vec3
  /** Piezas que tapan a esta y se apartan al seleccionarla. */
  blockedBy: readonly PartId[]
}

const X: Vec3 = [1, 0, 0]
const Y: Vec3 = [0, 1, 0]
const FRONT: Vec3 = [0, 0, -1]

type PartData = Omit<PartSpec, 'id'>

// Los cuatro cables salen a distancias escalonadas para que sus nombres no se
// encimen en la vista explosionada.
const data: Record<PartId, PartData> = {
  'side-panel': {
    home: [0.106, 0.225, 0],
    axis: X,
    travel: 1.3,
    radius: 0.33,
    label: [0, 0.27, 0],
    blockedBy: [],
  },
  'front-filter': {
    home: [0, 0.24, -0.2235],
    axis: FRONT,
    travel: 0.2,
    radius: 0.2,
    label: [0, 0.21, 0],
    blockedBy: [],
  },
  'top-filter': {
    home: [0, 0.4525, 0],
    axis: Y,
    travel: 0.16,
    radius: 0.18,
    label: [0, 0.03, 0],
    blockedBy: [],
  },
  'cable-pcie': {
    home: [0.055, 0.17, -0.03],
    axis: X,
    travel: 1.19,
    radius: 0.1,
    label: [0, 0.13, -0.02],
    blockedBy: [],
  },
  'cable-atx': {
    home: [-0.02, 0.2, -0.07],
    axis: X,
    travel: 1.07,
    radius: 0.14,
    label: [0, -0.02, -0.06],
    blockedBy: [],
  },
  'cable-eps': {
    home: [-0.09, 0.3, -0.058],
    axis: X,
    travel: 1.31,
    radius: 0.2,
    label: [0, 0.1, 0.03],
    blockedBy: [],
  },
  'cable-sata': {
    home: [-0.055, 0.1, -0.04],
    axis: X,
    travel: 0.95,
    radius: 0.07,
    label: [0, -0.07, -0.03],
    blockedBy: [],
  },
  gpu: {
    home: [-0.034, 0.213, 0.0725],
    axis: X,
    travel: 0.5,
    radius: 0.15,
    label: [0, 0.045, 0.05],
    blockedBy: ['cable-pcie'],
  },
  cooler: {
    home: [0, 0.34, 0.08],
    axis: X,
    travel: 0.7,
    radius: 0.11,
    label: [0, 0.085, 0],
    blockedBy: [],
  },
  'ram-a': {
    home: [-0.068, 0.34, 0.008],
    axis: X,
    travel: 0.27,
    radius: 0.08,
    label: [0, 0.085, 0],
    blockedBy: [],
  },
  'ram-b': {
    home: [-0.068, 0.34, -0.016],
    axis: X,
    travel: 0.44,
    radius: 0.08,
    label: [0, 0.15, 0],
    blockedBy: [],
  },
  cpu: {
    home: [-0.087, 0.34, 0.09],
    axis: X,
    travel: 0.55,
    radius: 0.05,
    label: [0, 0.04, 0],
    blockedBy: ['cooler'],
  },
  m2: {
    home: [-0.0915, 0.262, 0.06],
    axis: X,
    travel: 0.17,
    radius: 0.055,
    label: [0, 0.025, 0],
    blockedBy: ['gpu'],
  },
  hdd: {
    home: [0, 0.066, -0.13],
    axis: X,
    travel: 0.45,
    radius: 0.1,
    label: [0, 0.035, 0],
    blockedBy: ['cable-sata'],
  },
  'fan-front': {
    home: [0, 0.3, -0.2045],
    axis: X,
    travel: 0.9,
    radius: 0.09,
    label: [0, 0.08, 0],
    blockedBy: [],
  },
  'fan-rear': {
    home: [0, 0.34, 0.2045],
    axis: X,
    travel: 0.9,
    radius: 0.09,
    label: [0, 0.08, 0],
    blockedBy: [],
  },
  psu: {
    home: [-0.02, 0.045, 0.145],
    axis: X,
    travel: 0.25,
    radius: 0.12,
    label: [0, 0.06, 0],
    blockedBy: ['cable-pcie', 'cable-atx', 'cable-eps'],
  },
  motherboard: {
    home: [-0.094, 0.27, 0.075],
    axis: X,
    travel: 0.06,
    radius: 0.2,
    label: [0, -0.13, -0.09],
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
  },
  chassis: {
    home: [0, 0.225, 0],
    axis: X,
    travel: 0,
    radius: 0.33,
    label: [-0.105, 0.26, 0.2],
    blockedBy: [],
  },
}

export const PARTS: Readonly<Record<PartId, PartSpec>> = Object.fromEntries(
  PART_IDS.map((id) => [id, { id, ...data[id] }]),
) as Record<PartId, PartSpec>

/** Posición en el orden de retiro: 0 es lo primero que sale. */
export function removalOrder(id: PartId): number {
  return PART_IDS.indexOf(id)
}

/** Posición del ancla de una pieza desplazada `distance` metros por su eje. */
export function partPosition(spec: PartSpec, distance: number): Vec3 {
  return [
    spec.home[0] + spec.axis[0] * distance,
    spec.home[1] + spec.axis[1] * distance,
    spec.home[2] + spec.axis[2] * distance,
  ]
}

const EXTERIOR: Vec3 = [1, 0.42, -0.62]
const INTERIOR: Vec3 = [1, 0.16, -0.38]

/**
 * Desde dónde mirar una pieza con el equipo armado, como dirección del objetivo
 * hacia la cámara. Lo de adentro se mira bajo y por el lado abierto, para que
 * el techo del gabinete no lo tape.
 */
export function viewDirection(id: PartId): Vec3 {
  switch (id) {
    case 'chassis':
    case 'side-panel':
      return EXTERIOR
    case 'front-filter':
      return [0.55, 0.3, -1]
    case 'top-filter':
      return [0.7, 0.9, -0.6]
    case 'fan-front':
      // Su cara interior solo se ve desde atrás.
      return [1, 0.16, 0.55]
    default:
      return INTERIOR
  }
}

/** Distancia de cámara que encuadra la pieza con aire alrededor. */
export function focusDistance(spec: PartSpec): number {
  return Math.max(0.34, spec.radius * 4.4)
}
