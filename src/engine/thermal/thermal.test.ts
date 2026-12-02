import { describe, expect, it } from 'vitest'
import { createDesktop } from '../scenarios/desktop/machine'
import { fanOf, part } from '../test-utils'
import {
  AMBIENT_C,
  LOAD,
  airflow,
  caseHeat,
  loadTestPassed,
  readSensors,
  statusOf,
  toTemps,
} from '.'

const cpu = (machine = createDesktop(), load: number = LOAD.full) =>
  readSensors(machine, load).find((s) => s.id === 'cpu')?.c ?? NaN

describe('modelo térmico', () => {
  it('un equipo sano a plena carga queda en zona normal', () => {
    const sensors = readSensors(createDesktop(), LOAD.full)
    expect(sensors.map((s) => s.id)).toEqual(['cpu', 'gpu'])
    expect(loadTestPassed(sensors)).toBe(true)
  })

  it('en reposo se acerca a la temperatura ambiente', () => {
    expect(cpu(createDesktop(), LOAD.idle)).toBeLessThan(AMBIENT_C + 10)
  })

  it('el polvo del disipador calienta', () => {
    const dirty = createDesktop()
    part(dirty, 'cooler').dust = 1
    expect(cpu(dirty)).toBeGreaterThan(cpu())
  })

  it('la pasta seca calienta', () => {
    const dry = createDesktop()
    part(dry, 'cpu').thermalPaste = { quality: 0 }
    expect(cpu(dry)).toBeGreaterThan(cpu())
  })

  it('un ventilador detenido calienta más que cualquier otra cosa', () => {
    const stopped = createDesktop()
    fanOf(part(stopped, 'cooler')).header = null
    const dusty = createDesktop()
    part(dusty, 'cooler').dust = 1
    expect(cpu(stopped)).toBeGreaterThan(cpu(dusty))
  })

  it('sin disipador no hay flujo de aire', () => {
    const machine = createDesktop()
    part(machine, 'cooler').installed = false
    expect(airflow(machine.components.cooler)).toBe(0)
    expect(airflow(undefined)).toBe(0)
  })

  it('un disipador pasivo cuenta como flujo completo', () => {
    const machine = createDesktop()
    delete part(machine, 'cooler').fan
    part(machine, 'cooler').dust = 0
    expect(airflow(machine.components.cooler)).toBe(1)
  })

  it('filtros y ventiladores sucios suben la temperatura del gabinete', () => {
    const machine = createDesktop()
    const clean = caseHeat(machine)
    part(machine, 'front-filter').dust = 1
    expect(caseHeat(machine)).toBeGreaterThan(clean)
  })

  it('un gabinete sin filtros ni ventiladores no suma calor', () => {
    const machine = createDesktop()
    for (const id of ['front-filter', 'top-filter', 'fan-front', 'fan-rear']) {
      part(machine, id).installed = false
    }
    expect(caseHeat(machine)).toBe(0)
  })

  it('estrangula desde 95 °C y se apaga desde 105 °C', () => {
    expect(statusOf(94.9)).toBe('normal')
    expect(statusOf(95)).toBe('throttling')
    expect(statusOf(105)).toBe('shutdown')
  })

  it('no aprueba una prueba de carga tibia pero alta', () => {
    expect(loadTestPassed([{ id: 'cpu', c: 88, status: 'normal' }])).toBe(false)
  })

  it('convierte las lecturas en un mapa por sensor', () => {
    expect(toTemps([{ id: 'cpu', c: 60, status: 'normal' }])).toEqual({ cpu: 60 })
  })

  it('ignora piezas que no se calientan o que no están', () => {
    const machine = createDesktop()
    part(machine, 'gpu').installed = false
    expect(readSensors(machine, LOAD.full).map((s) => s.id)).toEqual(['cpu'])
  })
})
