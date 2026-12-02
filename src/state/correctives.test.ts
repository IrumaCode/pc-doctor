import { beforeEach, describe, expect, it } from 'vitest'
import type { ActionOptions, ToolId } from '../engine'
import { diagnoseAction, machineOffers, screwOffers, targetOffers, type Offer } from '../ui/offers'
import { ORDERS, orderNumber } from '../ui/orders'
import { setClock, useServiceStore } from './serviceStore'

// Cada correctivo jugado de principio a fin usando solo lo que ofrece la
// interfaz: si una acción necesaria no aparece en la ficha, la prueba falla.

setClock(() => 0)
const store = () => useServiceStore.getState()

function offersFor(target: string | null, tool: ToolId | null): Offer[] {
  const { sim, holdBlades } = store()
  if (target === null || target === 'mains' || target === 'monitor') return machineOffers(sim, tool)
  return [...targetOffers(sim, target, tool, holdBlades), ...screwOffers(sim, target, tool)]
}

function act(verb: string, target: string | null = null, tool: ToolId | null = null, options?: ActionOptions) {
  store().setTool(tool)
  const offer = offersFor(target, tool).find(
    (o) =>
      o.action.verb === verb &&
      (target === null || o.action.target === target || o.action.target.startsWith(`${target}-`)) &&
      Object.entries(options ?? {}).every(([k, v]) => o.action.options?.[k as keyof ActionOptions] === v),
  )
  if (!offer) throw new Error(`La interfaz no ofrece ${verb} sobre ${target ?? 'el equipo'} con ${tool ?? 'las manos'}`)
  const blocked = store().dispatch(offer.action).find((e) => e.type === 'blocked')
  if (blocked) throw new Error(`${verb} ${target}: ${JSON.stringify(blocked)}`)
}

function screws(holder: string, order: number[], verb: 'unscrew' | 'screw', tool: ToolId | null = 'screwdriver') {
  store().setTool(tool)
  for (const n of order) {
    const offer = screwOffers(store().sim, holder, tool).find((o) => o.index === n && o.action.verb === verb)
    if (!offer) throw new Error(`${holder} ${n}: ${verb} no ofrecido`)
    store().dispatch(offer.action)
  }
}

const diagnose = (cause: string) => store().dispatch(diagnoseAction(cause))

const POWER_DOWN = () => {
  if (store().sim.machine.power.running) act('shutdown')
  act('psu-switch', null, null, { on: false })
  act('unplug')
  act('drain')
}
const STRAP = () => act('attach-strap', null, 'esd-strap')
const OPEN = () => {
  screws('side-panel', [1, 2], 'unscrew', null)
  act('open', 'side-panel')
}
const CLOSE = () => {
  act('close', 'side-panel')
  screws('side-panel', [1, 2], 'screw', null)
  act('plug-in')
  act('psu-switch', null, null, { on: true })
}
const PASTE = () => {
  act('disconnect', 'cooler')
  screws('cooler', [1, 3, 2, 4], 'unscrew')
  act('remove', 'cooler')
  act('clean-paste', 'cpu', 'isopropyl')
  act('apply-paste', 'cpu', 'thermal-paste')
  act('install', 'cooler')
  screws('cooler', [1, 3, 2, 4], 'screw')
  act('connect', 'cooler', null, { header: 'cpu-fan' })
}

function expectSolved() {
  const { session } = store().sim
  expect(session.status).toBe('complete')
  expect(session.score).toBe(100)
  expect(session.penalties).toEqual([])
}

describe('los seis correctivos se resuelven desde la interfaz', () => {
  it('E1: no enciende', () => {
    store().restart('e1')
    expect(store().screen.kind).toBe('off')
    act('power-on')
    expect(store().screen.kind).toBe('no-signal')
    act('inspect', 'mains')
    OPEN()
    act('measure', 'psu', 'psu-tester')
    diagnose('psu-failure')
    POWER_DOWN()
    STRAP()
    for (const cable of ['cable-atx', 'cable-eps', 'cable-pcie']) act('disconnect', cable)
    screws('psu', [1, 2, 3, 4], 'unscrew')
    act('remove', 'psu')
    act('replace', 'psu')
    act('install', 'psu')
    screws('psu', [1, 2, 3, 4], 'screw')
    for (const cable of ['cable-atx', 'cable-eps', 'cable-pcie']) act('connect', cable)
    CLOSE()
    act('power-on')
    expectSolved()
    expect(store().screen.kind).toBe('desktop')
  })

  it('E2: pitidos sin imagen', () => {
    store().restart('e2')
    act('power-on')
    expect(store().screen).toEqual({ kind: 'no-image', beep: '3-long' })
    diagnose('ram-unseated')
    POWER_DOWN()
    STRAP()
    OPEN()
    act('inspect', 'ram-b')
    act('reseat', 'ram-b')
    CLOSE()
    act('power-on')
    expectSolved()
  })

  it('E3: se apaga bajo carga', () => {
    store().restart('e3')
    act('load-test', null, 'software')
    diagnose('cpu-overheat')
    POWER_DOWN()
    STRAP()
    OPEN()
    store().setHoldBlades(true)
    act('blow', 'cooler', 'compressed-air')
    PASTE()
    CLOSE()
    act('power-on')
    act('load-test', null, 'software')
    expectSolved()
  })

  it('E4: disco fallando', () => {
    store().restart('e4')
    act('read-smart', 'hdd', 'software')
    diagnose('hdd-failing')
    act('backup', 'hdd', 'software')
    POWER_DOWN()
    STRAP()
    OPEN()
    act('disconnect', 'cable-sata')
    screws('hdd', [1, 2], 'unscrew')
    act('remove', 'hdd')
    act('replace', 'hdd')
    act('install', 'hdd')
    screws('hdd', [1, 2], 'screw')
    act('connect', 'cable-sata')
    CLOSE()
    act('power-on')
    expectSolved()
  })

  it('E5: artefactos en pantalla', () => {
    store().restart('e5')
    act('inspect', 'monitor')
    act('load-test', null, 'software')
    expect(store().screen.kind).toBe('artifacts')
    diagnose('gpu-overheat')
    POWER_DOWN()
    STRAP()
    OPEN()
    store().setHoldBlades(true)
    act('blow', 'gpu', 'compressed-air')
    act('disconnect', 'cable-pcie')
    screws('gpu', [1], 'unscrew')
    act('reseat', 'gpu')
    screws('gpu', [1], 'screw')
    act('connect', 'cable-pcie')
    CLOSE()
    act('power-on')
    act('load-test', null, 'software')
    expectSolved()
    expect(store().screen.kind).toBe('desktop')
  })

  it('E6: ventilador frenado', () => {
    store().restart('e6')
    expect(store().screen.kind).toBe('fan-warning')
    OPEN()
    act('inspect', 'cooler')
    diagnose('cpu-fan-failure')
    POWER_DOWN()
    STRAP()
    act('reroute', 'cable-eps')
    act('disconnect', 'cooler')
    act('replace', 'cooler', null, { part: 'fan' })
    act('connect', 'cooler', null, { header: 'cpu-fan' })
    CLOSE()
    act('power-on')
    expectSolved()
    expect(store().screen.kind).toBe('desktop')
  })
})

describe('diagnóstico desde la interfaz', () => {
  beforeEach(() => store().restart('e2'))

  it('equivocarse cuesta y permite intentar de nuevo', () => {
    diagnose('os-corruption')
    expect(store().sim.session.score).toBe(90)
    expect(store().sim.session.diagnosis).toBeNull()
    act('power-on')
    diagnose('ram-unseated')
    expect(store().sim.session.diagnosis).toBe('ram-unseated')
    expect(store().sim.session.score).toBe(90)
  })

  it('revisar la toma y el monitor solo se ofrece en reparaciones', () => {
    const external = (id: string) => machineOffers(store().sim, null).some((o) => o.action.target === id)
    expect(external('mains')).toBe(true)
    expect(external('monitor')).toBe(true)
    store().restart('preventive')
    expect(external('mains')).toBe(false)
  })
})

describe('órdenes', () => {
  it('hay siete, cada una con su número', () => {
    expect(ORDERS.map((o) => o.id)).toEqual(['preventive', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6'])
    expect(ORDERS.map((o) => orderNumber(o.id))).toEqual(['0042', '0043', '0044', '0045', '0046', '0047', '0048'])
    expect(orderNumber('desconocida')).toBe('0042')
  })
})
