import { describe, expect, it } from 'vitest'
import { buildReport } from '../scoring/report'
import {
  CLOSE_UP,
  OPEN_PANEL,
  PASTE_JOB,
  POWER_DOWN,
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

const DUST_TARGETS = ['fan-front', 'fan-rear', 'cooler', 'gpu']
const EXTERIOR_DUST = ['psu', 'front-filter', 'top-filter']

const BLOW_ALL: Step[] = [
  ...DUST_TARGETS.map((id) => a('blow', id, 'compressed-air', { holdBlades: true })),
  ...EXTERIOR_DUST.map((id) => a('blow', id, 'compressed-air')),
]

const RESEAT: Step[] = [
  a('reseat', 'ram-a'),
  a('reseat', 'ram-b'),
  a('disconnect', 'cable-pcie'),
  ...unscrewAll(['gpu-1']),
  a('reseat', 'gpu'),
  ...screwAll(['gpu-1']),
  a('connect', 'cable-pcie'),
]

/** Los nueve pasos del mantenimiento preventivo, en orden y sin errores. */
const FULL_SERVICE: Step[] = [
  a('record-baseline', 'machine', 'software'),
  ...POWER_DOWN,
  ...STRAP,
  ...OPEN_PANEL,
  a('inspect', 'motherboard'),
  ...BLOW_ALL,
  ...PASTE_JOB,
  ...RESEAT,
  a('tidy-cables', 'machine', 'cable-ties'),
  ...CLOSE_UP,
  a('power-on'),
  a('load-test', 'machine', 'software'),
]

describe('preventivo de escritorio: camino correcto', () => {
  const { state, events } = play(createScenario('desktop', 'preventive'), FULL_SERVICE)

  it('completa los nueve pasos en orden', () => {
    const steps = events.flatMap((e) => (e.type === 'step-done' ? [e.step] : []))
    expect(steps).toEqual([
      'baseline',
      'power-down',
      'esd',
      'open',
      'dust',
      'paste',
      'reseat',
      'cables',
      'close',
    ])
  })

  it('cierra el servicio con puntaje perfecto', () => {
    expect(state.session.status).toBe('complete')
    expect(state.session.score).toBe(100)
    expect(codes(events)).toEqual([])
    expect(events.at(-1)).toEqual({ type: 'service-complete', score: 100 })
  })

  it('baja las temperaturas respecto al registro inicial', () => {
    const { before, after } = buildReport(state).temps
    expect(before?.cpu).toBeGreaterThan(85)
    expect(after?.cpu).toBeLessThan(70)
    expect(after?.gpu).toBeLessThan(before?.gpu ?? 0)
  })

  it('anota el trabajo realizado sin repetirlo', () => {
    const work = buildReport(state).work
    expect(work).toContainEqual({ verb: 'apply-paste', target: 'cpu' })
    expect(work).toContainEqual({ verb: 'reseat', target: 'gpu' })
    expect(work.filter((w) => w.verb === 'blow' && w.target === 'cooler')).toHaveLength(1)
  })
})

describe('preventivo de escritorio: errores graves', () => {
  const fresh = () => createScenario('desktop', 'preventive')

  it('penaliza trabajar con el cable conectado, una sola vez mientras siga conectado', () => {
    const { state, events } = play(fresh(), [
      a('record-baseline', 'machine', 'software'),
      a('shutdown'),
      ...STRAP,
      ...OPEN_PANEL,
      a('inspect', 'motherboard'),
      a('blow', 'cooler', 'compressed-air', { holdBlades: true }),
      a('blow', 'gpu', 'compressed-air', { holdBlades: true }),
    ])
    expect(codes(events).filter((c) => c === 'energized')).toHaveLength(1)
    expect(state.session.score).toBeLessThanOrEqual(80)
  })

  it('vuelve a penalizar si se reconecta y se sigue trabajando', () => {
    const { events } = play(fresh(), [
      a('record-baseline', 'machine', 'software'),
      a('shutdown'),
      ...OPEN_PANEL,
      a('blow', 'cooler', 'compressed-air', { holdBlades: true }),
      a('unplug'),
      a('plug-in'),
      a('blow', 'gpu', 'compressed-air', { holdBlades: true }),
    ])
    expect(codes(events).filter((c) => c === 'energized')).toHaveLength(2)
  })

  it('penaliza tocar sin pulsera y daña la pieza a la tercera descarga', () => {
    const { state, events } = play(fresh(), [
      a('record-baseline', 'machine', 'software'),
      ...POWER_DOWN,
      ...OPEN_PANEL,
      a('reseat', 'ram-a'),
      a('reseat', 'ram-b'),
      a('reseat', 'ram-a'),
    ])
    expect(codes(events).filter((c) => c === 'no-esd-strap')).toHaveLength(3)
    expect(state.machine.components['ram-a']?.health).toBe(0.5)
    expect(events).toContainEqual({ type: 'damaged', target: 'ram-a', health: 0.5 })
  })

  it('penaliza soplar un ventilador sin sujetar las aspas', () => {
    const { events } = play(fresh(), [
      a('record-baseline', 'machine', 'software'),
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      a('inspect', 'motherboard'),
      a('blow', 'fan-front', 'compressed-air'),
    ])
    expect(codes(events)).toContain('fan-spun')
  })

  it('bloquea abrir la fuente de poder', () => {
    const { state, events } = once(fresh(), a('open', 'psu'))
    expect(blockedReason(events)).toBe('psu-never-open')
    expect(state.session.score).toBe(100)
  })

  it('cobra reemplazar una pieza sana', () => {
    const { events } = play(fresh(), [
      a('record-baseline', 'machine', 'software'),
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      a('remove', 'ram-a'),
      a('replace', 'ram-a'),
    ])
    expect(codes(events)).toContain('unneeded-replacement')
  })

  it('penaliza saltarse pasos, una vez por paso', () => {
    const { events } = play(fresh(), [
      ...POWER_DOWN,
      a('unplug'),
    ], true)
    expect(codes(events)).toEqual(['out-of-order'])
  })

  it('penaliza aflojar el disipador fuera del orden en cruz, una vez', () => {
    const { events } = play(fresh(), [
      a('record-baseline', 'machine', 'software'),
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      a('inspect', 'motherboard'),
      ...BLOW_ALL,
      a('disconnect', 'cooler'),
      ...unscrewAll(['cooler-1', 'cooler-2', 'cooler-3', 'cooler-4']),
    ])
    expect(codes(events)).toEqual(['not-cross-pattern'])
  })

  it('penaliza poner pasta sobre la vieja y no da el paso por hecho', () => {
    const { state, events } = play(fresh(), [
      a('record-baseline', 'machine', 'software'),
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      a('inspect', 'motherboard'),
      ...BLOW_ALL,
      a('disconnect', 'cooler'),
      ...unscrewAll(['cooler-1', 'cooler-3', 'cooler-2', 'cooler-4']),
      a('remove', 'cooler'),
      a('apply-paste', 'cpu', 'thermal-paste'),
      a('install', 'cooler'),
      ...screwAll(['cooler-1', 'cooler-3', 'cooler-2', 'cooler-4']),
      a('connect', 'cooler'),
    ])
    expect(codes(events)).toEqual(['paste-over-old'])
    expect(state.session.stepsDone).not.toContain('paste')
  })
})
