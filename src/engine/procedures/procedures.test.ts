import { describe, expect, it } from 'vitest'
import { createScenario } from '../scenarios/factory'
import {
  OPEN_PANEL,
  POWER_DOWN,
  STRAP,
  a,
  blockedReason,
  codes,
  once,
  play,
  type Step,
} from '../test-utils'

const fresh = (id = 'e5') => createScenario('desktop', id)

/** Equipo apagado, sin energía, con pulsera y abierto: listo para trabajar. */
const READY: Step[] = [...POWER_DOWN, ...STRAP, ...OPEN_PANEL]

interface Case {
  name: string
  scenario?: string
  before?: Step[]
  step: Step
  reason: string
}

const CASES: Case[] = [
  { name: 'apagar un equipo apagado', before: [a('shutdown')], step: a('shutdown'), reason: 'already-off' },
  { name: 'encender un equipo encendido', step: a('power-on'), reason: 'already-on' },
  {
    name: 'poner el interruptor donde ya está',
    step: a('psu-switch', 'machine', null, { on: true }),
    reason: 'already-on',
  },
  {
    name: 'apagar el interruptor apagado',
    before: [a('psu-switch', 'machine', null, { on: false })],
    step: a('psu-switch', 'machine', null, { on: false }),
    reason: 'already-off',
  },
  { name: 'desenchufar dos veces', before: [a('unplug')], step: a('unplug'), reason: 'already-unplugged' },
  { name: 'enchufar enchufado', step: a('plug-in'), reason: 'already-plugged' },
  { name: 'descargar con el cable puesto', step: a('drain'), reason: 'unplug-first' },
  { name: 'ponerse la pulsera dos veces', before: STRAP, step: a('attach-strap', 'machine', 'esd-strap'), reason: 'strap-on' },
  { name: 'quitarse una pulsera que no lleva', step: a('remove-strap'), reason: 'strap-off' },
  { name: 'usar un objetivo inexistente', step: a('remove', 'tarjeta-de-sonido'), reason: 'invalid-target' },
  { name: 'abrir una pieza como si fuera panel', step: a('open', 'gpu'), reason: 'invalid-target' },
  { name: 'usar la herramienta equivocada', step: a('blow', 'gpu', 'brush'), reason: 'wrong-tool' },
  { name: 'desatornillar a mano', before: READY, step: a('unscrew', 'gpu-1'), reason: 'wrong-tool' },
  { name: 'tocar adentro con el panel cerrado', step: a('reseat', 'ram-a'), reason: 'panel-closed' },
  {
    name: 'desatornillar adentro con el panel cerrado',
    step: a('unscrew', 'gpu-1', 'screwdriver'),
    reason: 'panel-closed',
  },
  { name: 'abrir el panel con tornillos', step: a('open', 'side-panel'), reason: 'screws-in' },
  { name: 'sacar algo tapado', before: READY, step: a('remove', 'm2'), reason: 'blocked-by' },
  { name: 'sacar algo atornillado', before: READY, step: a('remove', 'hdd'), reason: 'blocked-by' },
  {
    name: 'sacar el disipador atornillado',
    before: [...READY, a('disconnect', 'cooler')],
    step: a('remove', 'cooler'),
    reason: 'screws-in',
  },
  {
    name: 'sacar el disipador conectado',
    before: [...READY, ...['cooler-1', 'cooler-3', 'cooler-2', 'cooler-4'].map((id) => a('unscrew', id, 'screwdriver'))],
    step: a('remove', 'cooler'),
    reason: 'disconnect-first',
  },
  {
    name: 'desatornillar dos veces',
    before: [...READY, a('unscrew', 'gpu-1', 'screwdriver')],
    step: a('unscrew', 'gpu-1', 'screwdriver'),
    reason: 'already-removed',
  },
  { name: 'atornillar lo que está puesto', before: READY, step: a('screw', 'gpu-1', 'screwdriver'), reason: 'already-in' },
  {
    name: 'atornillar con un tornillo que no está en el tapete',
    before: [...READY, a('unscrew', 'gpu-1', 'screwdriver')],
    step: a('screw', 'gpu-1', 'screwdriver', { from: 'hdd-1' }),
    reason: 'not-on-mat',
  },
  {
    name: 'atornillar una pieza que no está',
    before: [
      ...READY,
      a('disconnect', 'cable-sata'),
      a('unscrew', 'hdd-1', 'screwdriver'),
      a('unscrew', 'hdd-2', 'screwdriver'),
      a('remove', 'hdd'),
    ],
    step: a('screw', 'hdd-1', 'screwdriver'),
    reason: 'part-missing',
  },
  { name: 'atornillar el panel abierto', before: READY, step: a('screw', 'side-panel-1'), reason: 'panel-open' },
  { name: 'abrir el panel abierto', before: READY, step: a('open', 'side-panel'), reason: 'already-open' },
  {
    name: 'sacar una pieza ya fuera',
    before: [...READY, a('remove', 'ram-a')],
    step: a('remove', 'ram-a'),
    reason: 'already-removed',
  },
  { name: 'instalar lo instalado', before: READY, step: a('install', 'ram-a'), reason: 'already-installed' },
  {
    name: 'reasentar lo que no está',
    before: [...READY, a('remove', 'ram-a')],
    step: a('reseat', 'ram-a'),
    reason: 'not-installed',
  },
  { name: 'cambiar una pieza instalada', before: READY, step: a('replace', 'ram-a'), reason: 'remove-first' },
  {
    name: 'cambiar el ventilador de algo sin ventilador',
    before: READY,
    step: a('replace', 'ram-a', null, { part: 'fan' }),
    reason: 'no-fan',
  },
  {
    name: 'cambiar el ventilador de fábrica de la tarjeta',
    before: READY,
    step: a('replace', 'gpu', null, { part: 'fan' }),
    reason: 'no-fan',
  },
  {
    name: 'cambiar un ventilador conectado',
    before: READY,
    step: a('replace', 'cooler', null, { part: 'fan' }),
    reason: 'disconnect-first',
  },
  { name: 'conectar algo sin conector', before: READY, step: a('connect', 'ram-a'), reason: 'no-connector' },
  { name: 'desconectar algo sin conector', before: READY, step: a('disconnect', 'ram-a'), reason: 'no-connector' },
  { name: 'conectar lo conectado', before: READY, step: a('connect', 'cable-sata'), reason: 'already-connected' },
  {
    name: 'desconectar lo desconectado',
    before: [...READY, a('disconnect', 'cable-sata')],
    step: a('disconnect', 'cable-sata'),
    reason: 'already-disconnected',
  },
  {
    name: 'conectar un ventilador sin su pieza',
    before: [
      ...READY,
      a('disconnect', 'cooler'),
      ...['cooler-1', 'cooler-3', 'cooler-2', 'cooler-4'].map((id) => a('unscrew', id, 'screwdriver')),
      a('remove', 'cooler'),
    ],
    step: a('connect', 'cooler'),
    reason: 'not-installed',
  },
  { name: 'reubicar algo que no es cable', before: READY, step: a('reroute', 'gpu'), reason: 'not-a-cable' },
  { name: 'limpiar pasta donde no hay', before: READY, step: a('clean-paste', 'ram-a', 'isopropyl'), reason: 'no-paste' },
  { name: 'poner pasta donde no va', before: READY, step: a('apply-paste', 'ram-a', 'thermal-paste'), reason: 'no-paste' },
  { name: 'limpiar la pasta bajo el disipador', before: READY, step: a('clean-paste', 'cpu', 'isopropyl'), reason: 'blocked-by' },
  { name: 'línea base con el equipo apagado', before: [a('shutdown')], step: a('record-baseline', 'machine', 'software'), reason: 'machine-off' },
  { name: 'prueba de carga apagado', before: [a('shutdown')], step: a('load-test', 'machine', 'software'), reason: 'machine-off' },
  { name: 'medir algo que no es la fuente', before: OPEN_PANEL, step: a('measure', 'gpu', 'multimeter'), reason: 'not-measurable' },
  {
    name: 'medir la fuente sin energía',
    before: [a('shutdown'), a('unplug'), ...OPEN_PANEL],
    step: a('measure', 'psu', 'multimeter'),
    reason: 'needs-power',
  },
  { name: 'leer SMART de algo sin disco', step: a('read-smart', 'gpu', 'software'), reason: 'no-smart' },
  { name: 'leer SMART apagado', before: [a('shutdown')], step: a('read-smart', 'hdd', 'software'), reason: 'machine-off' },
  { name: 'respaldar algo sin disco', step: a('backup', 'gpu', 'software'), reason: 'no-smart' },
  { name: 'respaldar apagado', before: [a('shutdown')], step: a('backup', 'hdd', 'software'), reason: 'machine-off' },
  { name: 'diagnosticar sin causa', step: a('diagnose'), reason: 'no-cause' },
  {
    name: 'diagnosticar en el preventivo',
    scenario: 'preventive',
    step: a('diagnose', 'machine', null, { cause: 'x' }),
    reason: 'nothing-to-diagnose',
  },
  {
    name: 'diagnosticar dos veces',
    before: [a('diagnose', 'machine', null, { cause: 'gpu-overheat' })],
    step: a('diagnose', 'machine', null, { cause: 'gpu-overheat' }),
    reason: 'already-diagnosed',
  },
]

describe('acciones bloqueadas', () => {
  it.each(CASES)('bloquea $name', ({ scenario, before = [], step, reason }) => {
    const ready = play(fresh(scenario), before)
    const { state, events } = once(ready.state, step)
    expect(blockedReason(events)).toBe(reason)
    expect(state.machine).toEqual(ready.state.machine)
    expect(state.session.score).toBe(ready.state.session.score)
  })

  it('no aplica penalizaciones de una acción que al final se bloquea', () => {
    const { state, events } = once(fresh(), a('reseat', 'ram-a'))
    expect(codes(events)).toEqual([])
    expect(state.session.penalties).toEqual([])
  })
})

describe('energía', () => {
  it('apagar el interruptor con el equipo encendido es un apagado brusco', () => {
    const { state, events } = once(fresh(), a('psu-switch', 'machine', null, { on: false }))
    expect(codes(events)).toEqual(['hard-power-off'])
    expect(state.machine.power.running).toBe(false)
  })

  it('el interruptor alterna si no se indica la posición', () => {
    const { state } = play(fresh(), [a('shutdown'), a('psu-switch'), a('psu-switch')])
    expect(state.machine.power.psuSwitchOn).toBe(true)
  })

  it('desenchufar con el equipo encendido es un apagado brusco', () => {
    const { state, events } = once(fresh(), a('unplug'))
    expect(codes(events)).toEqual(['hard-power-off'])
    expect(state.machine.power.running).toBe(false)
  })

  it('penaliza trabajar sin descargar los condensadores, una vez', () => {
    const { events } = play(fresh(), [
      a('shutdown'),
      a('unplug'),
      ...STRAP,
      ...OPEN_PANEL,
      a('reseat', 'ram-a'),
      a('reseat', 'ram-b'),
    ])
    expect(codes(events)).toEqual(['residual-charge'])
  })

  it('no arranca sin cable o con el interruptor en O', () => {
    const { events } = play(fresh(), [a('shutdown'), a('unplug'), a('power-on')])
    expect(events).toContainEqual({
      type: 'reading',
      reading: { kind: 'post', result: 'no-power', beep: null, warnings: [] },
    })
  })
})

describe('arranque y pitidos', () => {
  const postAfter = (steps: Step[]) => {
    const { events } = play(fresh('e5'), [...READY, ...steps, a('plug-in'), a('psu-switch', 'machine', null, { on: true }), a('power-on')])
    const post = events.filter((e) => e.type === 'reading').at(-1)
    return post?.type === 'reading' ? post.reading : null
  }

  it('sin el cable de 24 pines no hay energía', () => {
    expect(postAfter([a('disconnect', 'cable-atx')])).toMatchObject({ result: 'no-power' })
  })

  it('sin el cable del procesador suenan cinco cortos', () => {
    expect(postAfter([a('disconnect', 'cable-eps')])).toMatchObject({ beep: '5-short' })
  })

  it('sin memorias suenan tres largos', () => {
    expect(postAfter([a('remove', 'ram-a'), a('remove', 'ram-b')])).toMatchObject({ beep: '3-long' })
  })

  it('sin la alimentación de la tarjeta suena uno largo y dos cortos', () => {
    expect(postAfter([a('disconnect', 'cable-pcie')])).toMatchObject({ beep: '1-long-2-short' })
  })
})

describe('limpieza', () => {
  it('la brocha quita menos polvo que el aire', () => {
    const { state } = play(fresh(), [...READY, a('brush', 'gpu', 'brush')])
    expect(state.machine.components.gpu?.dust).toBe(0.4)
  })

  it('los filtros se soplan desde afuera, sin abrir', () => {
    const { state, events } = play(fresh(), [a('blow', 'front-filter', 'compressed-air')])
    expect(codes(events)).toEqual([])
    expect(state.machine.components['front-filter']?.dust).toBeLessThan(0.05)
  })
})

describe('inspección', () => {
  it('describe lo que se ve en cada pieza', () => {
    const { events } = play(createScenario('desktop', 'preventive'), [
      ...POWER_DOWN,
      ...STRAP,
      ...OPEN_PANEL,
      a('disconnect', 'cable-sata'),
      a('remove', 'ram-a'),
      a('inspect', 'front-filter'),
      a('inspect', 'cable-sata'),
      a('inspect', 'ram-a'),
      a('inspect', 'ram-b'),
    ], true)
    const findings = events.flatMap((e) =>
      e.type === 'reading' && e.reading.kind === 'inspection' ? [e.reading.findings] : [],
    )
    expect(findings).toEqual([['dusty'], ['disconnected'], ['removed'], ['looks-fine']])
  })

  it('la fuente sana mide dentro de tolerancia', () => {
    const { events } = play(fresh(), [...OPEN_PANEL, a('measure', 'psu', 'multimeter')])
    expect(events).toContainEqual({
      type: 'reading',
      reading: { kind: 'rails', volts: { v12: 12.1, v5: 5.05, v3_3: 3.32 }, withinTolerance: true },
    })
  })

  it('un disco sano da SMART sano', () => {
    const { events } = play(fresh(), [a('read-smart', 'm2', 'software')])
    expect(events).toContainEqual({
      type: 'reading',
      reading: { kind: 'smart', target: 'm2', reallocatedSectors: 0, pendingSectors: 0, verdict: 'healthy' },
    })
  })

  it('un disco ilegible no se puede respaldar', () => {
    const state = fresh('e4')
    const hdd = state.machine.components.hdd
    if (hdd) hdd.health = 0
    expect(blockedReason(once(state, a('backup', 'hdd', 'software')).events)).toBe('unreadable')
  })
})
