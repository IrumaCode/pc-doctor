// BIOS ficticio del simulador. Los códigos reales cambian según el fabricante;
// esta tabla es propia y la interfaz la muestra tal cual, aclarándolo.

export const BEEP_CODES = {
  '1-short': 'ok',
  '5-short': 'cpu',
  '3-long': 'memory',
  '1-long-2-short': 'video',
} as const

export type BeepCode = keyof typeof BEEP_CODES

export type PostWarning = 'cpu-fan-error'
