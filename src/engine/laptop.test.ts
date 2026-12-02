import { describe, expect, it } from 'vitest'
import type { ScenarioSpec } from './model/scenario'
import type { ComponentState, MachineState } from './model/types'
import { createSimulation } from './scenarios/factory'
import { a, blockedReason, codes, once, play } from './test-utils'

// Equipo portátil mínimo, solo para comprobar que las reglas de batería y de
// longitud de tornillos salen de los datos y no de condicionales por tipo.

const COVER = 'bottom-cover'

function part(id: string, kind: ComponentState['kind'], extra: Partial<ComponentState> = {}): ComponentState {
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
    access: [COVER],
    exterior: false,
    ...extra,
  }
}

function laptop(swollen = false): MachineState {
  return {
    type: 'laptop',
    power: { mainsConnected: false, psuSwitchOn: null, running: false, residualCharge: true },
    panels: { [COVER]: { open: false } },
    screws: {
      'cover-short': { holds: COVER, removed: false, lengthMm: 3, interior: false, thumb: false, cross: null, damages: 'board' },
      'cover-long': { holds: COVER, removed: false, lengthMm: 6, interior: false, thumb: false, cross: null, damages: 'board' },
    },
    components: {
      board: part('board', 'board'),
      battery: part('battery', 'battery', { connector: true, swollen }),
      'ram-soldered': part('ram-soldered', 'ram', { soldered: true }),
      'ram-slot': part('ram-slot', 'ram'),
    },
  }
}

const spec: ScenarioSpec = {
  id: 'fixture',
  machineType: 'laptop',
  mode: 'preventive',
  symptom: 'symptom.fixture',
  setup: {},
  faulty: [],
  diagnosis: null,
  enforceOrder: false,
  steps: [{ id: 'only', matches: [], done: [{ type: 'flag', flag: 'never' }] }],
  success: [{ type: 'flag', flag: 'never' }],
}

const OPEN_COVER = [
  a('unscrew', 'cover-short', 'screwdriver'),
  a('unscrew', 'cover-long', 'screwdriver'),
  a('open', COVER),
  a('attach-strap', 'machine', 'esd-strap'),
]

describe('portátil: mismo motor, otros datos', () => {
  it('no tiene interruptor de fuente', () => {
    const { events } = once(createSimulation(spec, laptop()), a('psu-switch'))
    expect(blockedReason(events)).toBe('no-psu-switch')
  })

  it('con la batería conectada el equipo sigue energizado', () => {
    const { events } = play(createSimulation(spec, laptop()), [...OPEN_COVER, a('reseat', 'ram-slot')])
    expect(codes(events)).toEqual(['energized'])
  })

  it('soltar la batería no se penaliza: es la forma de quitar la energía', () => {
    const { state, events } = play(createSimulation(spec, laptop()), [
      ...OPEN_COVER,
      a('disconnect', 'battery', 'plastic-pick'),
      a('drain'),
      a('reseat', 'ram-slot'),
    ])
    expect(codes(events)).toEqual([])
    expect(state.machine.power.residualCharge).toBe(false)
  })

  it('no deja descargar con la batería puesta', () => {
    const { events } = play(createSimulation(spec, laptop()), [a('drain')], true)
    expect(blockedReason(events)).toBe('unplug-first')
  })

  it('arranca con la batería aunque no tenga cargador', () => {
    const { state } = play(createSimulation(spec, laptop()), [a('power-on')])
    expect(state.machine.power.running).toBe(true)
  })

  it('desenchufar el cargador con batería no apaga el equipo', () => {
    const state = createSimulation(spec, laptop())
    state.machine.power.mainsConnected = true
    state.machine.power.running = true
    const result = once(state, a('unplug'))
    expect(codes(result.events)).toEqual([])
    expect(result.state.machine.power.running).toBe(true)
  })

  it('un tornillo largo en un alojamiento corto daña la placa', () => {
    const { state, events } = play(createSimulation(spec, laptop()), [
      ...OPEN_COVER,
      a('close', COVER),
      a('screw', 'cover-short', 'screwdriver', { from: 'cover-long' }),
    ])
    expect(codes(events)).toEqual(['long-screw'])
    expect(state.machine.components.board?.health).toBe(0.5)
    expect(state.session.mat).toEqual([{ origin: 'cover-short', lengthMm: 3 }])
  })

  it('un tornillo corto en un alojamiento largo no daña nada', () => {
    const { events } = play(createSimulation(spec, laptop()), [
      ...OPEN_COVER,
      a('close', COVER),
      a('screw', 'cover-long', 'screwdriver', { from: 'cover-short' }),
    ])
    expect(codes(events)).toEqual([])
  })

  it('la memoria soldada no se saca ni se cambia', () => {
    const ready = play(createSimulation(spec, laptop()), [
      ...OPEN_COVER,
      a('disconnect', 'battery', 'plastic-pick'),
      a('drain'),
    ])
    expect(blockedReason(once(ready.state, a('remove', 'ram-soldered')).events)).toBe('soldered')
    expect(blockedReason(once(ready.state, a('replace', 'ram-soldered')).events)).toBe('soldered')
  })

  it('perforar una batería hinchada con algo metálico termina el servicio', () => {
    const { state, events } = play(createSimulation(spec, laptop(true)), [
      ...OPEN_COVER,
      a('disconnect', 'battery', 'screwdriver'),
    ])
    expect(events).toContainEqual({ type: 'service-failed', code: 'battery-punctured' })
    expect(state.session).toMatchObject({ status: 'failed', score: 0 })
    expect(blockedReason(once(state, a('drain')).events)).toBe('service-over')
  })

  it('una batería hinchada se suelta con la púa plástica sin consecuencias', () => {
    const { state, events } = play(createSimulation(spec, laptop(true)), [
      ...OPEN_COVER,
      a('inspect', 'battery'),
      a('disconnect', 'battery', 'plastic-pick'),
    ])
    expect(codes(events)).toEqual([])
    expect(state.session.status).toBe('active')
    expect(events).toContainEqual({
      type: 'reading',
      reading: { kind: 'inspection', target: 'battery', findings: ['swollen'] },
    })
  })
})
