import { describe, expect, it } from 'vitest'
import type { EngineEvent, Reading } from '../model/events'
import {
  CLOSE_UP,
  COOLER_CROSS,
  OPEN_PANEL,
  PASTE_JOB,
  POWER_DOWN,
  POWER_DOWN_STOPPED,
  STRAP,
  a,
  blockedReason,
  codes,
  once,
  play,
  screwAll,
  unscrewAll,
  type Step,
} from '../test-utils'
import { createScenario } from './factory'

const fresh = (id: string) => createScenario('desktop', id)

const diagnose = (cause: string): Step => a('diagnose', 'machine', null, { cause })

function readings<K extends Reading['kind']>(events: EngineEvent[], kind: K) {
  return events.flatMap((e) =>
    e.type === 'reading' && e.reading.kind === kind ? [e.reading as Extract<Reading, { kind: K }>] : [],
  )
}

function expectCompleted(result: ReturnType<typeof play>) {
  expect(result.state.session.status).toBe('complete')
  expect(result.state.session.score).toBe(100)
  expect(codes(result.events)).toEqual([])
  expect(result.state.session.stepsDone).toEqual([
    'diagnose',
    'power-down',
    'esd',
    'open',
    'repair',
    'verify',
  ])
}

const PSU_CABLES = ['cable-atx', 'cable-eps', 'cable-pcie']
const PSU_SCREWS = ['psu-1', 'psu-2', 'psu-3', 'psu-4']

describe('E1: no enciende por fuente dañada', () => {
  const E1_PATH: Step[] = [
    a('power-on'),
    a('inspect', 'mains'),
    ...OPEN_PANEL,
    a('measure', 'psu', 'psu-tester'),
    diagnose('psu-failure'),
    ...POWER_DOWN_STOPPED,
    ...STRAP,
    ...PSU_CABLES.map((id) => a('disconnect', id)),
    ...unscrewAll(PSU_SCREWS),
    a('remove', 'psu'),
    a('replace', 'psu'),
    a('install', 'psu'),
    ...screwAll(PSU_SCREWS),
    ...PSU_CABLES.map((id) => a('connect', id)),
    ...CLOSE_UP,
    a('power-on'),
  ]

  it('se resuelve descartando la toma, midiendo y cambiando la fuente', () => {
    const result = play(fresh('e1'), E1_PATH)
    expectCompleted(result)
    const [first, last] = [readings(result.events, 'post')[0], readings(result.events, 'post').at(-1)]
    expect(first?.result).toBe('no-power')
    expect(last).toEqual({ kind: 'post', result: 'started', beep: '1-short', warnings: [] })
    expect(readings(result.events, 'rails')[0]).toEqual({
      kind: 'rails',
      volts: { v12: 0, v5: 0, v3_3: 0 },
      withinTolerance: false,
    })
  })

  it('cobra cambiar la fuente sin diagnosticar', () => {
    const { events } = play(fresh('e1'), [
      ...POWER_DOWN_STOPPED,
      ...STRAP,
      ...OPEN_PANEL,
      ...PSU_CABLES.map((id) => a('disconnect', id)),
      ...unscrewAll(PSU_SCREWS),
      a('remove', 'psu'),
      a('replace', 'psu'),
    ])
    expect(codes(events)).toEqual(['no-diagnosis'])
  })

  it('cobra un diagnóstico equivocado y no lo da por bueno', () => {
    const { state, events } = play(fresh('e1'), [diagnose('ram-unseated')])
    expect(codes(events)).toEqual(['wrong-diagnosis'])
    expect(events).toContainEqual({ type: 'diagnosed', cause: 'ram-unseated', correct: false })
    expect(state.session.diagnosis).toBeNull()
  })

  it('penaliza adivinar la causa sin pruebas', () => {
    const { state, events } = play(fresh('e1'), [diagnose('psu-failure')])
    expect(codes(events)).toEqual(['guess'])
    expect(state.session.diagnosis).toBe('psu-failure')
  })

  it('bloquea abrir la fuente', () => {
    expect(blockedReason(once(fresh('e1'), a('open', 'psu')).events)).toBe('psu-never-open')
  })

  it('penaliza desconectar los cables de la fuente con la toma conectada', () => {
    const { events } = play(fresh('e1'), [...OPEN_PANEL, ...STRAP, a('disconnect', 'cable-atx')])
    expect(codes(events)).toEqual(['energized'])
  })
})

describe('E2: pitidos sin imagen por memoria mal asentada', () => {
  const E2_PATH: Step[] = [
    a('power-on'),
    diagnose('ram-unseated'),
    ...POWER_DOWN,
    ...STRAP,
    ...OPEN_PANEL,
    a('inspect', 'ram-b'),
    a('reseat', 'ram-b'),
    ...CLOSE_UP,
    a('power-on'),
  ]

  it('se resuelve leyendo los pitidos y reasentando el módulo', () => {
    const result = play(fresh('e2'), E2_PATH)
    expectCompleted(result)
    expect(readings(result.events, 'post')[0]?.beep).toBe('3-long')
    expect(readings(result.events, 'inspection')[0]?.findings).toEqual(['unseated'])
  })

  it('penaliza reasentar con el equipo energizado', () => {
    const { events } = play(fresh('e2'), [...OPEN_PANEL, ...STRAP, a('reseat', 'ram-b')])
    expect(codes(events)).toEqual(['energized'])
  })

  it('cobra cambiar una memoria que solo estaba floja', () => {
    const { events } = play(fresh('e2'), [
      a('power-on'),
      diagnose('ram-unseated'),
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      a('remove', 'ram-b'),
      a('replace', 'ram-b'),
    ])
    expect(codes(events)).toEqual(['unneeded-replacement'])
  })
})

describe('E3: se apaga bajo carga por pasta seca y polvo', () => {
  const E3_PATH: Step[] = [
    a('load-test', 'machine', 'software'),
    diagnose('cpu-overheat'),
    ...POWER_DOWN,
    ...STRAP,
    ...OPEN_PANEL,
    a('blow', 'cooler', 'compressed-air', { holdBlades: true }),
    ...PASTE_JOB,
    ...CLOSE_UP,
    a('power-on'),
    a('load-test', 'machine', 'software'),
  ]

  it('se resuelve limpiando y cambiando la pasta', () => {
    const result = play(fresh('e3'), E3_PATH)
    expectCompleted(result)
    const [before, after] = readings(result.events, 'temps')
    const cpu = (r: typeof before) => r?.sensors.find((s) => s.id === 'cpu')
    expect(cpu(before)?.status).toBe('throttling')
    expect(cpu(before)?.c).toBeGreaterThanOrEqual(95)
    expect(cpu(after)?.status).toBe('normal')
    expect(cpu(after)?.c).toBeLessThan(75)
  })

  it('no da por buena una verificación hecha antes de cerrar', () => {
    const { state } = play(fresh('e3'), [
      a('load-test', 'machine', 'software'),
      diagnose('cpu-overheat'),
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      a('blow', 'cooler', 'compressed-air', { holdBlades: true }),
      ...PASTE_JOB,
      a('plug-in'),
      a('psu-switch', 'machine', null, { on: true }),
      a('power-on'),
      a('load-test', 'machine', 'software'),
      a('close', 'side-panel'),
      a('screw', 'side-panel-1'),
      a('screw', 'side-panel-2'),
    ])
    expect(state.session.status).toBe('active')
  })

  it('penaliza aflojar el disipador sin pulsera', () => {
    const { events } = play(fresh('e3'), [
      ...POWER_DOWN,
      ...OPEN_PANEL,
      a('disconnect', 'cooler'),
    ])
    expect(codes(events)).toEqual(['no-esd-strap'])
  })
})

describe('E4: disco con sectores dañados', () => {
  const HDD_SCREWS = ['hdd-1', 'hdd-2']
  const SWAP: Step[] = [
    a('disconnect', 'cable-sata'),
    ...unscrewAll(HDD_SCREWS),
    a('remove', 'hdd'),
    a('replace', 'hdd'),
    a('install', 'hdd'),
    ...screwAll(HDD_SCREWS),
    a('connect', 'cable-sata'),
  ]

  it('se resuelve leyendo SMART, respaldando y cambiando el disco', () => {
    const result = play(fresh('e4'), [
      a('read-smart', 'hdd', 'software'),
      diagnose('hdd-failing'),
      a('backup', 'hdd', 'software'),
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      ...SWAP,
      ...CLOSE_UP,
      a('power-on'),
    ])
    expectCompleted(result)
    expect(readings(result.events, 'smart')[0]).toMatchObject({
      verdict: 'failing',
      reallocatedSectors: 412,
    })
  })

  it('castiga cambiar el disco sin respaldar: se pierden los datos', () => {
    const { state, events } = play(fresh('e4'), [
      a('read-smart', 'hdd', 'software'),
      diagnose('hdd-failing'),
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      ...SWAP,
      ...CLOSE_UP,
      a('power-on'),
    ])
    expect(codes(events)).toEqual(['data-lost'])
    expect(state.session.status).toBe('active')
  })
})

describe('E5: artefactos en pantalla por tarjeta gráfica recalentada', () => {
  const GPU_JOB: Step[] = [
    a('disconnect', 'cable-pcie'),
    ...unscrewAll(['gpu-1']),
    a('reseat', 'gpu'),
    ...screwAll(['gpu-1']),
    a('connect', 'cable-pcie'),
  ]

  it('se resuelve descartando el monitor, limpiando y reasentando', () => {
    const result = play(fresh('e5'), [
      a('inspect', 'monitor'),
      a('load-test', 'machine', 'software'),
      diagnose('gpu-overheat'),
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      a('blow', 'gpu', 'compressed-air', { holdBlades: true }),
      ...GPU_JOB,
      ...CLOSE_UP,
      a('power-on'),
      a('load-test', 'machine', 'software'),
    ])
    expectCompleted(result)
    const [before, after] = readings(result.events, 'temps')
    expect(before?.artifacts).toBe(true)
    expect(after?.artifacts).toBe(false)
  })

  it('penaliza soplar la tarjeta sin sujetar sus ventiladores', () => {
    const { events } = play(fresh('e5'), [
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      a('blow', 'gpu', 'compressed-air'),
    ])
    expect(codes(events)).toEqual(['fan-spun'])
  })
})

describe('E6: ventilador del procesador frenado y gastado', () => {
  const E6_START: Step[] = [
    a('shutdown'),
    a('power-on'),
    ...OPEN_PANEL,
    a('inspect', 'cooler'),
    diagnose('cpu-fan-failure'),
    ...POWER_DOWN,
    ...STRAP,
    a('reroute', 'cable-eps'),
    a('disconnect', 'cooler'),
    a('replace', 'cooler', null, { part: 'fan' }),
  ]

  it('se resuelve apartando el cable y cambiando el ventilador en su conector', () => {
    const result = play(fresh('e6'), [
      ...E6_START,
      a('connect', 'cooler', null, { header: 'cpu-fan' }),
      ...CLOSE_UP,
      a('power-on'),
    ])
    expectCompleted(result)
    const posts = readings(result.events, 'post')
    expect(posts[0]?.warnings).toEqual(['cpu-fan-error'])
    expect(posts.at(-1)?.warnings).toEqual([])
    expect(readings(result.events, 'inspection')[0]?.findings).toEqual([
      'fan-obstructed',
      'fan-worn',
    ])
  })

  it('mantiene el aviso si el ventilador va al conector equivocado', () => {
    const { state, events } = play(fresh('e6'), [
      ...E6_START,
      a('connect', 'cooler', null, { header: 'sys-fan' }),
      ...CLOSE_UP,
      a('power-on'),
    ])
    expect(readings(events, 'post').at(-1)?.warnings).toEqual(['cpu-fan-error'])
    expect(state.session.status).toBe('active')
  })

  it('apaga el equipo para protegerlo si se le exige con el ventilador detenido', () => {
    const { state, events } = play(fresh('e6'), [a('load-test', 'machine', 'software')])
    expect(readings(events, 'temps')[0]?.shutdown).toBe(true)
    expect(state.machine.power.running).toBe(false)
  })
})

describe('aprietes en cruz del disipador', () => {
  it('acepta el orden en cruz al aflojar y al apretar', () => {
    const { events } = play(fresh('e3'), [
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      a('disconnect', 'cooler'),
      ...unscrewAll(COOLER_CROSS),
      ...screwAll(COOLER_CROSS),
    ])
    expect(codes(events)).toEqual([])
  })
})
