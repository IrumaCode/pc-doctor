import { describe, expect, it } from 'vitest'
import { createScenario, simulate } from '../engine'
import { machineOffers, screwOffers, screwToolFits, targetOffers } from './offers'

const fresh = () => createScenario('desktop', 'preventive')
const verbs = (offers: { action: { verb: string } }[]) => offers.map((o) => o.action.verb)

describe('acciones sobre el equipo', () => {
  it('con las manos ofrece la energía según el estado', () => {
    expect(verbs(machineOffers(fresh(), null))).toEqual(['shutdown', 'psu-switch', 'unplug', 'drain'])
    const off = simulate(fresh(), { verb: 'shutdown', target: 'machine', tool: null, at: 1 }).state
    expect(verbs(machineOffers(off, null))[0]).toBe('power-on')
  })

  it('el interruptor propone la posición contraria a la actual', () => {
    const offer = machineOffers(fresh(), null).find((o) => o.action.verb === 'psu-switch')
    expect(offer?.action.options).toEqual({ on: false })
    expect(offer?.label).toEqual({ verb: 'psu-switch', on: false })
  })

  it('cada herramienta trae sus acciones', () => {
    expect(verbs(machineOffers(fresh(), 'software'))).toEqual(['record-baseline', 'load-test'])
    expect(verbs(machineOffers(fresh(), 'esd-strap'))).toEqual(['attach-strap'])
    expect(verbs(machineOffers(fresh(), 'cable-ties'))).toEqual(['tidy-cables'])
    expect(machineOffers(fresh(), 'brush')).toEqual([])
  })

  it('con la pulsera puesta ofrece quitarla', () => {
    const strapped = simulate(fresh(), { verb: 'attach-strap', target: 'machine', tool: 'esd-strap', at: 1 }).state
    expect(machineOffers(strapped, 'esd-strap')).toEqual([])
    expect(verbs(machineOffers(strapped, null))).toContain('remove-strap')
  })
})

describe('acciones sobre una pieza', () => {
  it('con las manos: inspeccionar, conectores y retirar', () => {
    expect(verbs(targetOffers(fresh(), 'cooler', null, false))).toEqual(['inspect', 'disconnect', 'remove'])
    expect(verbs(targetOffers(fresh(), 'ram-a', null, false))).toEqual(['inspect', 'reseat', 'remove'])
    expect(verbs(targetOffers(fresh(), 'cable-sata', null, false))).toEqual(['inspect', 'disconnect', 'reroute'])
  })

  it('un ventilador suelto se conecta eligiendo el conector y se puede cambiar', () => {
    const state = fresh()
    const cooler = state.machine.components.cooler
    if (cooler) cooler.connected = false
    const offers = targetOffers(state, 'cooler', null, false)
    expect(offers.filter((o) => o.action.verb === 'connect').map((o) => o.action.options?.header)).toEqual([
      'cpu-fan',
      'sys-fan',
    ])
    expect(offers.find((o) => o.action.verb === 'replace')?.action.options).toEqual({ part: 'fan' })
  })

  it('una pieza retirada se instala o se cambia', () => {
    const state = fresh()
    const ram = state.machine.components['ram-a']
    if (ram) ram.installed = false
    expect(verbs(targetOffers(state, 'ram-a', null, false))).toEqual(['inspect', 'install', 'replace'])
  })

  it('el aire respeta la opción de sujetar las aspas solo donde hay ventilador', () => {
    expect(targetOffers(fresh(), 'fan-front', 'compressed-air', true)[0]?.action.options).toEqual({ holdBlades: true })
    expect(targetOffers(fresh(), 'fan-front', 'compressed-air', false)[0]?.action.options).toBeUndefined()
    expect(targetOffers(fresh(), 'psu', 'compressed-air', true)[0]?.action.options).toBeUndefined()
  })

  it('cada herramienta solo donde tiene sentido', () => {
    const s = fresh()
    expect(verbs(targetOffers(s, 'gpu', 'brush', false))).toEqual(['brush'])
    expect(verbs(targetOffers(s, 'cpu', 'isopropyl', false))).toEqual(['clean-paste'])
    expect(targetOffers(s, 'gpu', 'isopropyl', false)).toEqual([])
    expect(verbs(targetOffers(s, 'cpu', 'thermal-paste', false))).toEqual(['apply-paste'])
    expect(targetOffers(s, 'gpu', 'thermal-paste', false)).toEqual([])
    expect(verbs(targetOffers(s, 'psu', 'multimeter', false))).toEqual(['measure'])
    expect(verbs(targetOffers(s, 'psu', 'psu-tester', false))).toEqual(['measure'])
    expect(targetOffers(s, 'gpu', 'multimeter', false)).toEqual([])
    expect(verbs(targetOffers(s, 'hdd', 'software', false))).toEqual(['read-smart', 'backup'])
    expect(targetOffers(s, 'gpu', 'software', false)).toEqual([])
    expect(verbs(targetOffers(s, 'cable-eps', 'plastic-pick', false))).toEqual(['disconnect'])
    expect(verbs(targetOffers(s, 'cable-eps', 'cable-ties', false))).toEqual(['reroute'])
    expect(targetOffers(s, 'gpu', 'cable-ties', false)).toEqual([])
    expect(targetOffers(s, 'gpu', 'screwdriver', false)).toEqual([])
  })

  it('el panel se abre o se cierra con las manos', () => {
    expect(verbs(targetOffers(fresh(), 'side-panel', null, false))).toEqual(['open'])
    expect(targetOffers(fresh(), 'side-panel', 'brush', false)).toEqual([])
  })

  it('el chasis no tiene acciones propias', () => {
    expect(targetOffers(fresh(), 'chassis', null, false)).toEqual([])
  })
})

describe('tornillos', () => {
  it('lista los tornillos de la pieza en orden numérico', () => {
    const offers = screwOffers(fresh(), 'motherboard', 'screwdriver')
    expect(offers.map((o) => o.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(offers.at(-1)?.action.target).toBe('motherboard-9')
  })

  it('los de mariposa se sueltan a mano; los demás, solo con destornillador', () => {
    expect(screwOffers(fresh(), 'side-panel', null)).toHaveLength(2)
    expect(screwOffers(fresh(), 'cooler', null)).toEqual([])
    expect(screwToolFits(fresh(), 'side-panel-1', null)).toBe(true)
    expect(screwToolFits(fresh(), 'cooler-1', null)).toBe(false)
    expect(screwToolFits(fresh(), 'cooler-1', 'screwdriver')).toBe(true)
    expect(screwToolFits(fresh(), 'no-existe', 'screwdriver')).toBe(false)
  })

  it('un tornillo suelto se ofrece para atornillar', () => {
    const state = simulate(fresh(), { verb: 'unscrew', target: 'side-panel-1', tool: null, at: 1 }).state
    const first = screwOffers(state, 'side-panel', null)[0]
    expect(first).toMatchObject({ removed: true, action: { verb: 'screw' } })
  })
})
