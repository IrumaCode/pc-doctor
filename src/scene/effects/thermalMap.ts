import { AMBIENT_C, type Temps } from '../../engine'
import type { PartId } from '../catalog'

// Termografía didáctica. El motor solo mide procesador y tarjeta gráfica; el
// resto de piezas toma una parte del calor del sensor que tiene al lado.

export type ThermalSet = 'before' | 'after'

interface Spread {
  from: string
  /** Fracción del calor del sensor que llega a esta pieza. */
  share: number
}

const SPREAD: Partial<Record<PartId, Spread>> = {
  cooler: { from: 'cpu', share: 0.8 },
  motherboard: { from: 'cpu', share: 0.45 },
  'ram-a': { from: 'cpu', share: 0.35 },
  'ram-b': { from: 'cpu', share: 0.35 },
  'cable-eps': { from: 'cpu', share: 0.2 },
  m2: { from: 'gpu', share: 0.55 },
  'cable-pcie': { from: 'gpu', share: 0.25 },
  'fan-rear': { from: 'cpu', share: 0.3 },
}

/** Lo que no está junto a un sensor recibe un poco del calor general. */
const CASE_SHARE = 0.12

export function partTemperature(temps: Temps | null, id: PartId): number | null {
  if (!temps) return null
  const own = temps[id]
  if (own !== undefined) return own
  const spread = SPREAD[id]
  const source = spread ? temps[spread.from] : undefined
  if (spread && source !== undefined) return AMBIENT_C + (source - AMBIENT_C) * spread.share
  const hottest = Math.max(AMBIENT_C, ...Object.values(temps))
  return AMBIENT_C + (hottest - AMBIENT_C) * CASE_SHARE
}

/** Gradiente de termografía: solo representa temperatura, en ningún otro lugar. */
export const THERMAL_STOPS = [
  { c: 25, color: '#2347C8' },
  { c: 50, color: '#1F9E78' },
  { c: 75, color: '#E3CF3B' },
  { c: 100, color: '#D3263A' },
] as const

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

const toHex = (values: number[]) =>
  `#${values.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

export function thermalColor(celsius: number): string {
  const first = THERMAL_STOPS[0]
  const last = THERMAL_STOPS[3]
  if (celsius <= first.c) return first.color
  if (celsius >= last.c) return last.color
  for (let i = 1; i < THERMAL_STOPS.length; i++) {
    const hi = THERMAL_STOPS[i]
    const lo = THERMAL_STOPS[i - 1]
    if (!hi || !lo || celsius > hi.c) continue
    const t = (celsius - lo.c) / (hi.c - lo.c)
    const [a, b] = [channels(lo.color), channels(hi.color)]
    return toHex(a.map((v, k) => v + ((b[k] ?? v) - v) * t))
  }
  return last.color
}
