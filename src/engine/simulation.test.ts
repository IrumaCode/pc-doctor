import { describe, expect, it } from 'vitest'
import { createScenario, createSimulation, listScenarios } from './scenarios/factory'
import { preventive as preventiveSpec } from './scenarios/desktop/scenarios'
import { createDesktop } from './scenarios/desktop/machine'
import { buildReport } from './scoring/report'
import { simulate } from './simulation'
import {
  CLOSE_UP,
  OPEN_PANEL,
  POWER_DOWN,
  STRAP,
  a,
  blockedReason,
  codes,
  once,
  play,
  type Step,
} from './test-utils'

const preventive = () => createScenario('desktop', 'preventive')

describe('simulate', () => {
  it('no modifica el estado de entrada', () => {
    const state = preventive()
    const snapshot = structuredClone(state)
    simulate(state, { verb: 'shutdown', target: 'machine', tool: null, at: 5 })
    expect(state).toEqual(snapshot)
  })

  it('da siempre el mismo resultado para la misma secuencia', () => {
    const steps: Step[] = [a('record-baseline', 'machine', 'software'), ...POWER_DOWN]
    expect(play(preventive(), steps)).toEqual(play(preventive(), steps))
  })

  it('mide el tiempo desde la primera acción con los tiempos que recibe', () => {
    let state = preventive()
    state = simulate(state, { verb: 'record-baseline', target: 'machine', tool: 'software', at: 2000 }).state
    state = simulate(state, { verb: 'shutdown', target: 'machine', tool: null, at: 9500 }).state
    expect(state.session.startedAt).toBe(2000)
    expect(state.session.elapsedMs).toBe(7500)
  })

  it('registra también las acciones bloqueadas, con su motivo', () => {
    const { state } = once(preventive(), a('close', 'side-panel'))
    expect(state.session.log.at(-1)).toMatchObject({ outcome: 'blocked', reason: 'already-closed' })
  })

  it('recuerda la herramienta usada', () => {
    const { state } = once(preventive(), a('record-baseline', 'machine', 'software'))
    expect(state.session.toolInHand).toBe('software')
  })

  it('no acepta más acciones con el servicio cerrado', () => {
    const state = preventive()
    state.session.status = 'complete'
    expect(blockedReason(once(state, a('shutdown')).events)).toBe('service-over')
  })

  it('borra las verificaciones al tocar el hardware', () => {
    const { state } = play(createScenario('desktop', 'e5'), [
      a('shutdown'),
      a('power-on'),
      ...OPEN_PANEL,
    ])
    expect(state.session.flags).not.toContain('post-ok')
  })
})

describe('fábrica de escenarios', () => {
  it('lista los siete escenarios de escritorio y ninguno de portátil todavía', () => {
    expect(listScenarios('desktop')).toEqual(['preventive', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6'])
    expect(listScenarios('laptop')).toEqual([])
  })

  it('siembra la falla sin tocar el equipo base', () => {
    const state = createScenario('desktop', 'e6')
    expect(state.machine.components.cooler?.fan).toMatchObject({ health: 0.3, obstructedBy: 'cable-eps' })
    expect(createDesktop().components.cooler?.fan?.health).toBe(1)
  })

  it('rechaza escenarios o equipos que no existen', () => {
    expect(() => createScenario('desktop', 'e9')).toThrow(/e9/)
    expect(() => createScenario('laptop', 'preventive')).toThrow(/preventive/)
  })

  it('rechaza parches sobre piezas inexistentes', () => {
    const spec = { ...preventiveSpec, setup: { components: { nada: { dust: 1 } } } }
    expect(() => createSimulation(spec, createDesktop())).toThrow(/nada/)
  })

  it('cada escenario empieza activo, con 100 puntos y sin pasos hechos', () => {
    for (const id of listScenarios('desktop')) {
      const { session, scenario } = createScenario('desktop', id)
      expect(session).toMatchObject({ status: 'active', score: 100, stepsDone: [] })
      expect(scenario.steps.length).toBeGreaterThan(0)
    }
  })
})

describe('puntaje', () => {
  it('nunca baja de cero', () => {
    const steps: Step[] = Array.from({ length: 25 }, () => a('reseat', 'ram-a'))
    const { state, events } = play(preventive(), [...POWER_DOWN, ...OPEN_PANEL, ...steps])
    expect(codes(events).length).toBeGreaterThan(20)
    expect(state.session.score).toBe(0)
  })
})

describe('informe de servicio', () => {
  it('reúne diagnóstico, observaciones, tiempo y temperaturas', () => {
    const { state } = play(createScenario('desktop', 'e2'), [
      a('power-on'),
      a('diagnose', 'machine', null, { cause: 'ram-unseated' }),
      ...POWER_DOWN,
      ...OPEN_PANEL,
      a('reseat', 'ram-b'),
      ...STRAP,
      ...CLOSE_UP,
      a('power-on'),
    ])
    const report = buildReport(state)
    expect(report).toMatchObject({
      scenarioId: 'e2',
      machineType: 'desktop',
      mode: 'corrective',
      status: 'complete',
      symptom: 'symptom.e2',
      diagnosis: 'ram-unseated',
      score: 95,
      diagnosisAttempts: 1,
      work: [{ verb: 'reseat', target: 'ram-b' }],
      temps: { before: null, after: null },
    })
    expect(report.observations.map((p) => p.code)).toEqual(['no-esd-strap'])
    expect(report.elapsedMs).toBeGreaterThan(0)
  })
})

describe('catálogo de causas', () => {
  it('cada correctivo declara una causa del catálogo y el preventivo ninguna', async () => {
    const { CAUSES } = await import('./model/codes')
    for (const id of listScenarios('desktop')) {
      const { diagnosis, mode } = createScenario('desktop', id).scenario
      if (mode === 'preventive') expect(diagnosis).toBeNull()
      else expect(CAUSES).toContain(diagnosis?.cause)
    }
  })

  it('cuenta los intentos de diagnóstico, también los equivocados', () => {
    const { state } = play(createScenario('desktop', 'e2'), [
      a('diagnose', 'machine', null, { cause: 'os-corruption' }),
      a('power-on'),
      a('diagnose', 'machine', null, { cause: 'ram-unseated' }),
    ])
    expect(buildReport(state).diagnosisAttempts).toBe(2)
  })
})
