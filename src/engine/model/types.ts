// Tipos del motor. Todo es dato serializable: sin clases, sin funciones.

import type { BlockReason, PenaltyCode } from './codes'

export type MachineType = 'desktop' | 'laptop'
export type ServiceMode = 'preventive' | 'corrective'

export const TOOL_IDS = [
  'screwdriver',
  'esd-strap',
  'compressed-air',
  'brush',
  'isopropyl',
  'thermal-paste',
  'multimeter',
  'psu-tester',
  'plastic-pick',
  'cable-ties',
  'software',
] as const

export type ToolId = (typeof TOOL_IDS)[number]

export const VERBS = [
  // Energía y seguridad
  'shutdown',
  'power-on',
  'psu-switch',
  'unplug',
  'plug-in',
  'drain',
  'attach-strap',
  'remove-strap',
  // Mecánica
  'unscrew',
  'screw',
  'open',
  'close',
  'remove',
  'install',
  'reseat',
  'replace',
  'connect',
  'disconnect',
  'reroute',
  'tidy-cables',
  // Limpieza
  'blow',
  'brush',
  'clean-paste',
  'apply-paste',
  // Diagnóstico
  'record-baseline',
  'load-test',
  'inspect',
  'measure',
  'read-smart',
  'backup',
  'diagnose',
] as const

export type Verb = (typeof VERBS)[number]

export type ComponentKind =
  | 'cpu'
  | 'cooler'
  | 'ram'
  | 'gpu'
  | 'psu'
  | 'storage'
  | 'fan'
  | 'board'
  | 'battery'
  | 'display'
  | 'keyboard'
  | 'cable'
  | 'filter'

/** Qué alimenta o transporta un cable: decide qué falla en el POST si está suelto. */
export type CableRole = 'board-power' | 'cpu-power' | 'gpu-power' | 'data'

/** Conector de la placa donde va un ventilador. `internal`: viene cableado de fábrica. */
export type FanHeader = 'cpu-fan' | 'sys-fan' | 'internal'

export interface FanState {
  /** Estado del rodamiento: 1 nuevo, 0 trabado. */
  health: number
  /** Conector donde está enchufado; `null` si está suelto. */
  header: FanHeader | null
  expectedHeader: FanHeader
  /** Id del cable que frena las aspas, si hay uno. */
  obstructedBy: string | null
}

export interface SmartState {
  reallocatedSectors: number
  pendingSectors: number
}

/** Una pieza que se calienta bajo carga y quién la enfría. */
export interface HeatSource {
  /** Grados que sube a carga completa con refrigeración perfecta. */
  baseC: number
  /** Id del componente que la refrigera. */
  cooledBy: string
}

export interface ComponentState {
  id: string
  kind: ComponentKind
  installed: boolean
  /** Bien asentada en su ranura. */
  seated: boolean
  /** Tiene un conector que se puede soltar. */
  connector: boolean
  connected: boolean
  /** 0 limpia, 1 tapada. */
  dust: number
  /** 0 dañada, 1 sana. */
  health: number
  /** No reemplazable (RAM soldada de portátil). */
  soldered: boolean
  swollen: boolean
  /** Piezas que hay que retirar o desconectar antes. */
  blockedBy: string[]
  /** Paneles que hay que abrir para tocarla. */
  access: string[]
  /** Se puede soplar e inspeccionar desde afuera. */
  exterior: boolean
  role?: CableRole
  heat?: HeatSource
  thermalPaste?: { quality: number }
  fan?: FanState
  smart?: SmartState
}

export interface Screw {
  /** Pieza o panel que sujeta. */
  holds: string
  removed: boolean
  /** Longitud del tornillo original, que es también la profundidad del alojamiento. */
  lengthMm: number
  /** Solo se alcanza con los paneles de la pieza abiertos. */
  interior: boolean
  /** De mariposa: se suelta a mano. */
  thumb: boolean
  /** Turno en el apriete en cruz, o `null` si no aplica. */
  cross: number | null
  /** Pieza que se daña si entra un tornillo más largo. `null`: la que sujeta. */
  damages: string | null
}

/** Tornillo suelto sobre el tapete magnético, recordando de dónde salió. */
export interface MatScrew {
  origin: string
  lengthMm: number
}

export interface PowerState {
  mainsConnected: boolean
  /** Interruptor trasero de la fuente; `null` si el equipo no tiene. */
  psuSwitchOn: boolean | null
  running: boolean
  /** Carga que queda en condensadores hasta pulsar encendido sin corriente. */
  residualCharge: boolean
}

export interface MachineState {
  type: MachineType
  power: PowerState
  panels: Record<string, { open: boolean }>
  screws: Record<string, Screw>
  components: Record<string, ComponentState>
}

export type Severity = 'minor' | 'major' | 'cost' | 'fatal'

export interface Penalty {
  code: PenaltyCode
  severity: Severity
  points: number
  target: string
  at: number
}

/** Temperatura por sensor, en grados Celsius. */
export type Temps = Record<string, number>

export interface LogEntry {
  at: number
  verb: Verb
  target: string
  tool: ToolId | null
  outcome: 'done' | 'blocked'
  reason?: BlockReason
}

export type ServiceStatus = 'active' | 'complete' | 'failed'

export interface SessionState {
  mode: ServiceMode
  status: ServiceStatus
  esdStrapOn: boolean
  toolInHand: ToolId | null
  log: LogEntry[]
  penalties: Penalty[]
  score: number
  startedAt: number | null
  elapsedMs: number
  /** Hechos del servicio: `post-ok`, `reseated:ram-a`, `once:energized`... */
  flags: string[]
  /** Pruebas reunidas para el diagnóstico: `psu-rails`, `beep-code`... */
  evidence: string[]
  diagnosis: string | null
  stepsDone: string[]
  tempsBefore: Temps | null
  tempsAfter: Temps | null
  mat: MatScrew[]
}

export interface ActionOptions {
  /** Soplar sujetando las aspas del ventilador. */
  holdBlades?: boolean
  /** Posición del interruptor de la fuente. */
  on?: boolean
  /** Conector donde enchufar un ventilador. */
  header?: FanHeader
  /** Tornillo del tapete que se usa, por su origen. */
  from?: string
  /** Causa que se declara al diagnosticar. */
  cause?: string
  /** Reemplazar solo una parte de la pieza. */
  part?: 'fan'
}

export interface Action {
  verb: Verb
  /** Id de pieza, tornillo o panel, `machine`, `mains` o `monitor`. */
  target: string
  tool: ToolId | null
  /** Milisegundos desde un origen que elige la interfaz. El motor no lee el reloj. */
  at: number
  options?: ActionOptions
}
