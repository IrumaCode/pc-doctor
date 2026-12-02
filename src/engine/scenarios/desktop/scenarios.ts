import type { CauseId } from '../../model/codes'
import type { Check, ComponentPatch, ScenarioSetup, ScenarioSpec, StepSpec } from '../../model/scenario'
import { SIDE_PANEL } from './machine'

// Escenarios del PC de escritorio. Solo datos: el estado inicial con la falla
// sembrada, la causa con sus pruebas y las condiciones de éxito.

const SIDE_SCREWS = [`${SIDE_PANEL}-1`, `${SIDE_PANEL}-2`]
const COOLER_SCREWS = ['cooler-1', 'cooler-2', 'cooler-3', 'cooler-4']

const flag = (name: string): Check => ({ type: 'flag', flag: name })

/** Apagado, sin cable, interruptor en O y condensadores descargados. */
const POWER_SAFE: Check[] = [
  { type: 'power', field: 'running', equals: false },
  { type: 'power', field: 'psuSwitchOn', equals: false },
  { type: 'power', field: 'mainsConnected', equals: false },
  { type: 'power', field: 'residualCharge', equals: false },
]

/** Panel puesto con sus tornillos. */
const CLOSED: Check[] = [
  { type: 'panel', id: SIDE_PANEL, open: false },
  { type: 'screws-in', holder: SIDE_PANEL },
]

const PREVENTIVE_DUST = ['front-filter', 'top-filter', 'fan-front', 'fan-rear', 'cooler', 'gpu', 'psu']

const PREVENTIVE_STEPS: StepSpec[] = [
  {
    id: 'baseline',
    matches: [{ verb: 'record-baseline' }],
    done: [flag('baseline-recorded')],
  },
  {
    id: 'power-down',
    matches: [{ verb: 'shutdown' }, { verb: 'psu-switch' }, { verb: 'unplug' }, { verb: 'drain' }],
    done: POWER_SAFE,
  },
  {
    id: 'esd',
    matches: [{ verb: 'attach-strap' }],
    done: [{ type: 'strap', equals: true }],
  },
  {
    id: 'open',
    matches: [
      { verb: 'unscrew', targets: SIDE_SCREWS },
      { verb: 'open', targets: [SIDE_PANEL] },
      { verb: 'inspect' },
    ],
    done: [{ type: 'panel', id: SIDE_PANEL, open: true }, flag('inspected')],
  },
  {
    id: 'dust',
    matches: [{ verb: 'blow' }, { verb: 'brush' }],
    done: PREVENTIVE_DUST.map((id) => ({ type: 'level', id, field: 'dust', atMost: 0.2 })),
  },
  {
    id: 'paste',
    matches: [
      { verb: 'disconnect', targets: ['cooler'] },
      { verb: 'unscrew', targets: COOLER_SCREWS },
      { verb: 'remove', targets: ['cooler'] },
      { verb: 'clean-paste' },
      { verb: 'apply-paste' },
      { verb: 'install', targets: ['cooler'] },
      { verb: 'screw', targets: COOLER_SCREWS },
      { verb: 'connect', targets: ['cooler'] },
    ],
    done: [
      { type: 'level', id: 'cpu', field: 'paste', atLeast: 0.9 },
      { type: 'component', id: 'cooler', field: 'installed', equals: true },
      { type: 'screws-in', holder: 'cooler' },
      { type: 'fan', id: 'cooler', header: 'cpu-fan' },
    ],
  },
  {
    id: 'reseat',
    matches: [
      { verb: 'reseat' },
      { verb: 'unscrew', targets: ['gpu-1'] },
      { verb: 'screw', targets: ['gpu-1'] },
      { verb: 'disconnect', targets: ['cable-pcie'] },
      { verb: 'connect', targets: ['cable-pcie'] },
    ],
    done: [
      flag('reseated:ram-a'),
      flag('reseated:ram-b'),
      flag('reseated:gpu'),
      { type: 'screws-in', holder: 'gpu' },
      { type: 'component', id: 'cable-pcie', field: 'connected', equals: true },
    ],
  },
  {
    id: 'cables',
    matches: [{ verb: 'tidy-cables' }, { verb: 'reroute' }],
    done: [flag('cables-tidied')],
  },
  {
    id: 'close',
    matches: [
      { verb: 'close', targets: [SIDE_PANEL] },
      { verb: 'screw', targets: SIDE_SCREWS },
      { verb: 'plug-in' },
      { verb: 'psu-switch' },
      { verb: 'power-on' },
      { verb: 'load-test' },
      { verb: 'remove-strap' },
    ],
    done: [
      ...CLOSED,
      { type: 'power', field: 'mainsConnected', equals: true },
      { type: 'power', field: 'psuSwitchOn', equals: true },
      flag('post-ok'),
      flag('load-test-ok'),
    ],
  },
]

const dusty = (dust: number): ComponentPatch => ({ dust })

export const preventive: ScenarioSpec = {
  id: 'preventive',
  machineType: 'desktop',
  mode: 'preventive',
  symptom: 'symptom.preventive',
  setup: {
    components: {
      'front-filter': dusty(0.7),
      'top-filter': dusty(0.7),
      'fan-front': dusty(0.6),
      'fan-rear': dusty(0.6),
      cooler: dusty(0.5),
      gpu: dusty(0.5),
      psu: dusty(0.5),
      cpu: { thermalPaste: { quality: 0.5 } },
    },
  },
  faulty: [],
  diagnosis: null,
  enforceOrder: true,
  steps: PREVENTIVE_STEPS,
  success: [{ type: 'steps-done' }],
}

interface CorrectiveSpec {
  id: string
  setup: ScenarioSetup
  faulty: string[]
  cause: CauseId
  evidence: string[]
  /** Estado del hardware una vez reparado. */
  repair: Check[]
  /** Prueba final, con el equipo cerrado. */
  verify: 'post-ok' | 'load-test-ok'
}

/** Todos los correctivos comparten la misma lista de pasos; cambia el diagnóstico y la reparación. */
function corrective(spec: CorrectiveSpec): ScenarioSpec {
  const diagnosis: Check = { type: 'diagnosis', cause: spec.cause }
  const verify: Check[] = [...CLOSED, flag(spec.verify)]
  return {
    id: spec.id,
    machineType: 'desktop',
    mode: 'corrective',
    symptom: `symptom.${spec.id}`,
    setup: spec.setup,
    faulty: spec.faulty,
    diagnosis: { cause: spec.cause, evidence: spec.evidence },
    enforceOrder: false,
    steps: [
      { id: 'diagnose', matches: [], done: [diagnosis] },
      { id: 'power-down', matches: [], done: POWER_SAFE },
      { id: 'esd', matches: [], done: [{ type: 'strap', equals: true }] },
      { id: 'open', matches: [], done: [{ type: 'panel', id: SIDE_PANEL, open: true }] },
      { id: 'repair', matches: [], done: spec.repair },
      { id: 'verify', matches: [], done: verify },
    ],
    success: [diagnosis, ...spec.repair, ...verify],
  }
}

const connected = (id: string): Check => ({ type: 'component', id, field: 'connected', equals: true })
const installed = (id: string): Check => ({ type: 'component', id, field: 'installed', equals: true })

/** E1. No enciende: fuente dañada. */
export const e1 = corrective({
  id: 'e1',
  setup: { power: { running: false }, components: { psu: { health: 0 } } },
  faulty: ['psu'],
  cause: 'psu-failure',
  evidence: ['mains-ok', 'psu-rails'],
  repair: [
    { type: 'level', id: 'psu', field: 'health', atLeast: 0.9 },
    installed('psu'),
    { type: 'screws-in', holder: 'psu' },
    connected('cable-atx'),
    connected('cable-eps'),
    connected('cable-pcie'),
  ],
  verify: 'post-ok',
})

/** E2. Enciende sin imagen y con pitidos: memoria mal asentada. */
export const e2 = corrective({
  id: 'e2',
  setup: { power: { running: false }, components: { 'ram-b': { seated: false } } },
  faulty: [],
  cause: 'ram-unseated',
  evidence: ['beep-code'],
  repair: [{ type: 'component', id: 'ram-b', field: 'seated', equals: true }],
  verify: 'post-ok',
})

/** E3. Se apaga o se pone lento bajo carga: pasta seca y disipador tapado. */
export const e3 = corrective({
  id: 'e3',
  setup: {
    components: { cooler: { dust: 0.75 }, cpu: { thermalPaste: { quality: 0.25 } } },
  },
  faulty: [],
  cause: 'cpu-overheat',
  evidence: ['load-temps'],
  repair: [
    { type: 'level', id: 'cooler', field: 'dust', atMost: 0.2 },
    { type: 'level', id: 'cpu', field: 'paste', atLeast: 0.9 },
    installed('cooler'),
    { type: 'screws-in', holder: 'cooler' },
    { type: 'fan', id: 'cooler', header: 'cpu-fan' },
  ],
  verify: 'load-test-ok',
})

/** E4. Lento, archivos dañados y clics: disco con sectores reasignados. */
export const e4 = corrective({
  id: 'e4',
  setup: {
    components: { hdd: { health: 0.3, smart: { reallocatedSectors: 412, pendingSectors: 37 } } },
  },
  faulty: ['hdd'],
  cause: 'hdd-failing',
  evidence: ['smart'],
  repair: [
    flag('data-backed-up'),
    { type: 'level', id: 'hdd', field: 'health', atLeast: 0.9 },
    installed('hdd'),
    { type: 'screws-in', holder: 'hdd' },
    connected('cable-sata'),
  ],
  verify: 'post-ok',
})

/** E5. Rayas y cuadros de colores: tarjeta gráfica recalentada por polvo. */
export const e5 = corrective({
  id: 'e5',
  setup: { components: { gpu: { dust: 1 } } },
  faulty: [],
  cause: 'gpu-overheat',
  evidence: ['monitor-ok', 'load-temps'],
  repair: [
    { type: 'level', id: 'gpu', field: 'dust', atMost: 0.2 },
    { type: 'component', id: 'gpu', field: 'seated', equals: true },
    { type: 'screws-in', holder: 'gpu' },
    connected('cable-pcie'),
  ],
  verify: 'load-test-ok',
})

/** E6. Ruido y aviso de ventilador: cable que frena las aspas y rodamiento gastado. */
export const e6 = corrective({
  id: 'e6',
  setup: { components: { cooler: { fan: { health: 0.3, obstructedBy: 'cable-eps' } } } },
  faulty: ['cooler'],
  cause: 'cpu-fan-failure',
  evidence: ['inspected:cooler'],
  repair: [
    { type: 'level', id: 'cooler', field: 'fan-health', atLeast: 0.9 },
    { type: 'fan', id: 'cooler', header: 'cpu-fan', unobstructed: true },
  ],
  verify: 'post-ok',
})

export const DESKTOP_SCENARIOS: readonly ScenarioSpec[] = [preventive, e1, e2, e3, e4, e5, e6]
