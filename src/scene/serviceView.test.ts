import { describe, expect, it } from 'vitest'
import { createScenario, simulate, type Action, type SimulationState } from '../engine'

type Step = Omit<Action, 'at'>
import { PARTS } from './catalog'
import { THERMAL_STOPS, partTemperature, thermalColor } from './effects/thermalMap'
import { SCREW_SPOTS, matSlot } from './parts/screwSpots'
import { CABLE_GAP, UNSEATED_GAP, dustOf, effectiveLift, fanSpeed, restingLift } from './serviceView'

function run(state: SimulationState, steps: Step[]): SimulationState {
  return steps.reduce((s, step, i) => simulate(s, { ...step, at: i + 1 }).state, state)
}

const fresh = () => createScenario('desktop', 'preventive')

describe('estado del motor en la escena', () => {
  it('todo está en su sitio al empezar', () => {
    const sim = fresh()
    for (const id of Object.keys(PARTS) as (keyof typeof PARTS)[]) {
      expect(restingLift(sim, id)).toBe(0)
    }
  })

  it('el panel abierto y las piezas retiradas descansan fuera, sobre su eje', () => {
    const sim = run(fresh(), [
      { verb: 'unscrew', target: 'side-panel-1', tool: null },
      { verb: 'unscrew', target: 'side-panel-2', tool: null },
      { verb: 'open', target: 'side-panel', tool: null },
      { verb: 'remove', target: 'ram-a', tool: null },
      { verb: 'disconnect', target: 'cable-sata', tool: null },
    ])
    expect(restingLift(sim, 'side-panel')).toBe(PARTS['side-panel'].travel)
    expect(restingLift(sim, 'ram-a')).toBe(PARTS['ram-a'].travel)
    expect(restingLift(sim, 'cable-sata')).toBe(CABLE_GAP)
    expect(restingLift(sim, 'chassis')).toBe(0)
  })

  it('una memoria mal asentada asoma unos milímetros (E2)', () => {
    const e2 = createScenario('desktop', 'e2')
    expect(restingLift(e2, 'ram-b')).toBe(UNSEATED_GAP)
    expect(restingLift(e2, 'ram-a')).toBe(0)
  })

  it('el diagrama explosionado saca todo, sin meter lo que ya está fuera', () => {
    const sim = fresh()
    expect(effectiveLift('exploded', sim, 'gpu')).toBe(PARTS.gpu.travel)
    expect(effectiveLift('assembled', sim, 'gpu')).toBe(0)
    expect(effectiveLift('thermal', sim, 'gpu')).toBe(0)
  })

  it('lee el polvo de cada pieza', () => {
    expect(dustOf(fresh(), 'front-filter')).toBe(0.7)
    expect(dustOf(fresh(), 'chassis')).toBe(0)
  })

  it('los ventiladores giran solo con el equipo encendido', () => {
    const sim = fresh()
    expect(fanSpeed(sim, 'cooler')).toBe(1)
    expect(fanSpeed(sim, 'ram-a')).toBe(0)
    expect(fanSpeed(run(sim, [{ verb: 'shutdown', target: 'machine', tool: null }]), 'cooler')).toBe(0)
  })

  it('un ventilador frenado o desconectado no gira', () => {
    const e6 = createScenario('desktop', 'e6')
    expect(fanSpeed(e6, 'cooler')).toBe(0)
    const loose = fresh()
    const fan = loose.machine.components.cooler?.fan
    if (fan) fan.header = null
    expect(fanSpeed(loose, 'cooler')).toBe(0)
  })
})

describe('termografía', () => {
  it('sin mediciones no hay nada que pintar', () => {
    expect(partTemperature(null, 'cpu')).toBeNull()
  })

  it('los sensores dan su valor; las piezas vecinas, una parte', () => {
    const temps = { cpu: 85, gpu: 75 }
    expect(partTemperature(temps, 'cpu')).toBe(85)
    expect(partTemperature(temps, 'cooler')).toBeCloseTo(25 + 60 * 0.8)
    expect(partTemperature(temps, 'm2')).toBeCloseTo(25 + 50 * 0.55)
    expect(partTemperature(temps, 'front-filter')).toBeCloseTo(25 + 60 * 0.12)
  })

  it('una pieza junto a un sensor sin medir toma el calor general', () => {
    expect(partTemperature({ cpu: 85 }, 'm2')).toBeCloseTo(25 + 60 * 0.12)
  })

  it('el gradiente va de azul a rojo y se recorta en los extremos', () => {
    expect(thermalColor(0)).toBe(THERMAL_STOPS[0].color)
    expect(thermalColor(25)).toBe(THERMAL_STOPS[0].color)
    expect(thermalColor(50)).toBe(THERMAL_STOPS[1].color.toLowerCase())
    expect(thermalColor(120)).toBe(THERMAL_STOPS[3].color)
    expect(thermalColor(62.5)).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('tornillos en la escena', () => {
  it('todo tornillo del motor tiene sitio en la escena', () => {
    for (const id of Object.keys(fresh().machine.screws)) {
      expect(SCREW_SPOTS[id], id).toBeDefined()
    }
  })

  it('las ranuras del tapete no se pisan', () => {
    const slots = Array.from({ length: 20 }, (_, i) => matSlot(i).join(','))
    expect(new Set(slots).size).toBe(20)
  })
})
