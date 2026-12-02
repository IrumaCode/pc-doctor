import { rpmRatio } from '../model/queries'
import { round } from '../model/session'
import type { ComponentState, MachineState, Temps } from '../model/types'

// Modelo térmico didáctico, no una simulación física:
//   temp = ambiente + calor del gabinete + carga × calor base × resistencia
// La resistencia sube con el polvo del disipador, la pasta seca y los
// ventiladores lentos o detenidos.

export const AMBIENT_C = 25
export const THROTTLE_C = 95
export const SHUTDOWN_C = 105
/** Máximo bajo carga para dar por buena una prueba de estrés. */
export const LOAD_OK_MAX_C = 85
export const LOAD = { idle: 0.15, full: 1 } as const

/** Grados que suma un gabinete con filtros y ventiladores tapados del todo. */
const CASE_DUST_C = 6
/** Cuánto frena el polvo el aire que pasa por un disipador. */
const DUST_DRAG = 0.4
/** Cuánto sube la resistencia sin ningún flujo de aire. */
const AIRFLOW_WEIGHT = 1.2
/** Cuánto sube la resistencia con la pasta completamente seca. */
const PASTE_WEIGHT = 0.5

export type ThermalStatus = 'normal' | 'throttling' | 'shutdown'

export interface SensorReading {
  id: string
  c: number
  status: ThermalStatus
}

/** Calor extra por filtros y ventiladores de gabinete sucios. */
export function caseHeat(machine: MachineState): number {
  const parts = Object.values(machine.components).filter(
    (c) => c.installed && (c.kind === 'filter' || c.kind === 'fan'),
  )
  if (parts.length === 0) return 0
  const dust = parts.reduce((sum, c) => sum + c.dust, 0) / parts.length
  return dust * CASE_DUST_C
}

/** Flujo de aire de un disipador, de 0 (nada) a 1 (limpio y a todas las vueltas). */
export function airflow(cooler: ComponentState | undefined): number {
  if (!cooler?.installed) return 0
  const ratio = cooler.fan ? rpmRatio(cooler.fan) : 1
  return ratio * (1 - DUST_DRAG * cooler.dust)
}

export function statusOf(celsius: number): ThermalStatus {
  if (celsius >= SHUTDOWN_C) return 'shutdown'
  if (celsius >= THROTTLE_C) return 'throttling'
  return 'normal'
}

function sensorTemp(machine: MachineState, source: ComponentState, load: number): number {
  const heat = source.heat
  if (!heat) return AMBIENT_C
  const flow = airflow(machine.components[heat.cooledBy])
  const paste = source.thermalPaste?.quality ?? 1
  const resistance = (1 + AIRFLOW_WEIGHT * (1 - flow)) * (1 + PASTE_WEIGHT * (1 - paste))
  return round(AMBIENT_C + caseHeat(machine) + load * heat.baseC * resistance, 1)
}

/** Lee todos los sensores del equipo a una carga entre 0 y 1. */
export function readSensors(machine: MachineState, load: number): SensorReading[] {
  return Object.values(machine.components)
    .filter((c) => c.installed && c.heat)
    .map((c) => {
      const celsius = sensorTemp(machine, c, load)
      return { id: c.id, c: celsius, status: statusOf(celsius) }
    })
    .sort((a, b) => a.id.localeCompare(b.id))
}

export function toTemps(sensors: readonly SensorReading[]): Temps {
  return Object.fromEntries(sensors.map((s) => [s.id, s.c]))
}

/** Prueba de carga superada: nada estrangulado y todo por debajo del máximo. */
export function loadTestPassed(sensors: readonly SensorReading[]): boolean {
  return sensors.every((s) => s.status === 'normal' && s.c < LOAD_OK_MAX_C)
}
