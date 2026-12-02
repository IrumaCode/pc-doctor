import { beforeEach, describe, expect, it } from 'vitest'
import { machineOffers, screwOffers, targetOffers, type Offer } from '../ui/offers'
import { readingKey, setClock, useServiceStore } from './serviceStore'

let now = 0
setClock(() => now)

beforeEach(() => {
  now = 1000
  useServiceStore.getState().restart('preventive')
})

const store = () => useServiceStore.getState()

describe('store del servicio', () => {
  it('manda la acción al motor con el tiempo desde el inicio', () => {
    now = 4500
    store().dispatch({ verb: 'record-baseline', target: 'machine', tool: 'software' })
    expect(store().sim.session.log.at(-1)).toMatchObject({ at: 3500, outcome: 'done' })
  })

  it('guarda los eventos y la última lectura de cada tipo', () => {
    const events = store().dispatch({ verb: 'record-baseline', target: 'machine', tool: 'software' })
    expect(store().feed.map((f) => f.event)).toEqual(events)
    expect(store().readings.temps?.kind).toBe('temps')
    expect(Object.keys(store().readings)).toEqual(
      expect.arrayContaining(['temps', 'smart:hdd', 'smart:m2']),
    )
  })

  it('numera los eventos sin repetir', () => {
    store().dispatch({ verb: 'shutdown', target: 'machine', tool: null })
    store().dispatch({ verb: 'shutdown', target: 'machine', tool: null })
    const ids = store().feed.map((f) => f.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('reinicia el servicio con el reloj en cero', () => {
    store().setTool('brush')
    store().dispatch({ verb: 'shutdown', target: 'machine', tool: null })
    now = 9000
    store().restart()
    expect(store().sim.session.log).toEqual([])
    expect(store().feed).toEqual([])
    expect(store().tool).toBeNull()
    expect(store().startedAt).toBe(9000)
  })

  it('identifica las lecturas por tipo y objetivo', () => {
    expect(readingKey({ kind: 'inspection', target: 'gpu', findings: [] })).toBe('inspection:gpu')
    expect(readingKey({ kind: 'post', result: 'no-power', beep: null, warnings: [] })).toBe('post')
  })
})

/** Busca entre lo que ofrece la interfaz la acción con ese verbo y objetivo. */
function pick(verb: string, target: string | null, tool: Parameters<typeof machineOffers>[1]): Offer {
  const { sim, holdBlades } = store()
  const offers = target
    ? [...targetOffers(sim, target, tool, holdBlades), ...screwOffers(sim, target, tool)]
    : machineOffers(sim, tool)
  const found = offers.find((o) => o.action.verb === verb && (target === null || o.action.target.startsWith(target)))
  if (!found) throw new Error(`La interfaz no ofrece ${verb} sobre ${target ?? 'el equipo'}`)
  return found
}

function act(verb: string, target: string | null, tool: Parameters<typeof machineOffers>[1] = null) {
  store().setTool(tool)
  const events = store().dispatch(pick(verb, target, tool).action)
  const blocked = events.find((e) => e.type === 'blocked')
  if (blocked) throw new Error(`${verb} ${target}: ${JSON.stringify(blocked)}`)
}

function screwsIn(holder: string, order: number[], verb: 'unscrew' | 'screw') {
  store().setTool('screwdriver')
  for (const n of order) {
    const offer = screwOffers(store().sim, holder, 'screwdriver').find((o) => o.index === n)
    if (!offer || offer.action.verb !== verb) throw new Error(`${holder} ${n}: ${verb} no ofrecido`)
    store().dispatch(offer.action)
  }
}

describe('el preventivo se completa solo con lo que ofrece la interfaz', () => {
  it('de principio a fin, sin penalizaciones', () => {
    act('record-baseline', null, 'software')
    act('shutdown', null)
    act('psu-switch', null)
    act('unplug', null)
    act('drain', null)
    act('attach-strap', null, 'esd-strap')
    act('unscrew', 'side-panel', null)
    act('unscrew', 'side-panel', null)
    act('open', 'side-panel')
    act('inspect', 'motherboard')
    store().setHoldBlades(true)
    for (const id of ['fan-front', 'fan-rear', 'cooler', 'gpu', 'psu', 'front-filter', 'top-filter']) {
      act('blow', id, 'compressed-air')
    }
    act('disconnect', 'cooler')
    screwsIn('cooler', [1, 3, 2, 4], 'unscrew')
    act('remove', 'cooler')
    act('clean-paste', 'cpu', 'isopropyl')
    act('apply-paste', 'cpu', 'thermal-paste')
    act('install', 'cooler')
    screwsIn('cooler', [1, 3, 2, 4], 'screw')
    act('connect', 'cooler')
    act('reseat', 'ram-a')
    act('reseat', 'ram-b')
    act('disconnect', 'cable-pcie')
    screwsIn('gpu', [1], 'unscrew')
    act('reseat', 'gpu')
    screwsIn('gpu', [1], 'screw')
    act('connect', 'cable-pcie')
    act('tidy-cables', null, 'cable-ties')
    act('close', 'side-panel')
    act('screw', 'side-panel', null)
    act('screw', 'side-panel', null)
    act('plug-in', null)
    act('psu-switch', null)
    act('power-on', null)
    act('load-test', null, 'software')

    const { session } = store().sim
    expect(session.status).toBe('complete')
    expect(session.score).toBe(100)
    expect(session.stepsDone).toHaveLength(9)
  })
})
