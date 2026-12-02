// Listas cerradas de códigos. La interfaz las usa como claves de i18n, así el
// compilador exige un texto por código en cada idioma.

export const PENALTY_CODES = [
  'energized',
  'residual-charge',
  'no-esd-strap',
  'not-cross-pattern',
  'long-screw',
  'out-of-order',
  'no-diagnosis',
  'unneeded-replacement',
  'battery-punctured',
  'hard-power-off',
  'data-lost',
  'fan-spun',
  'paste-over-old',
  'wrong-diagnosis',
  'guess',
] as const

export type PenaltyCode = (typeof PENALTY_CODES)[number]

export const BLOCK_REASONS = [
  // Reglas
  'psu-never-open',
  'invalid-target',
  'wrong-tool',
  'panel-closed',
  'soldered',
  'blocked-by',
  'screws-in',
  'disconnect-first',
  'service-over',
  // Energía
  'already-off',
  'already-on',
  'no-psu-switch',
  'already-unplugged',
  'already-plugged',
  'unplug-first',
  'strap-on',
  'strap-off',
  // Mecánica
  'already-removed',
  'already-in',
  'not-on-mat',
  'part-missing',
  'panel-open',
  'already-open',
  'already-closed',
  'already-installed',
  'not-installed',
  'remove-first',
  'no-fan',
  'no-connector',
  'already-connected',
  'already-disconnected',
  'not-a-cable',
  'no-paste',
  // Diagnóstico
  'machine-off',
  'not-measurable',
  'needs-power',
  'no-smart',
  'unreadable',
  'no-cause',
  'nothing-to-diagnose',
  'already-diagnosed',
] as const

export type BlockReason = (typeof BLOCK_REASONS)[number]

export const FINDINGS = [
  'looks-fine',
  'removed',
  'dusty',
  'unseated',
  'disconnected',
  'fan-obstructed',
  'fan-worn',
  'swollen',
  'outlet-ok',
  'monitor-ok',
] as const

export type Finding = (typeof FINDINGS)[number]

/**
 * Causas que se pueden declarar al diagnosticar: las de los escenarios y
 * algunas verosímiles que no corresponden a ninguno, para que diagnosticar
 * sea razonar con pruebas y no descartar entre las respuestas conocidas.
 */
export const CAUSES = [
  'psu-failure',
  'ram-unseated',
  'cpu-overheat',
  'hdd-failing',
  'gpu-overheat',
  'cpu-fan-failure',
  'motherboard-failure',
  'os-corruption',
  'monitor-failure',
] as const

export type CauseId = (typeof CAUSES)[number]

/** Pruebas que el motor registra al diagnosticar, salvo las de inspección por pieza. */
export const EVIDENCE = [
  'mains-ok',
  'monitor-ok',
  'psu-rails',
  'beep-code',
  'fan-warning',
  'load-temps',
  'smart',
] as const

export type EvidenceId = (typeof EVIDENCE)[number]
