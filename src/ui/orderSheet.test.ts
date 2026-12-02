import { describe, expect, it } from 'vitest'
import { buildReport, createScenario, simulate } from '../engine'
import { en } from '../i18n/en'
import { es } from '../i18n/es'
import { TOUR, useOnboarding } from '../state/onboardingStore'
import { orderSheet, orderText } from './orderSheet'

function wrongThenRight() {
  let sim = createScenario('desktop', 'e2')
  sim = simulate(sim, { verb: 'diagnose', target: 'machine', tool: null, at: 1, options: { cause: 'os-corruption' } }).state
  sim = simulate(sim, { verb: 'power-on', target: 'machine', tool: null, at: 2 }).state
  sim = simulate(sim, { verb: 'diagnose', target: 'machine', tool: null, at: 3, options: { cause: 'ram-unseated' } }).state
  return buildReport(sim)
}

describe('orden de servicio', () => {
  it('lleva equipo, motivo y diagnóstico con sus intentos', () => {
    const sheet = orderSheet(es, wrongThenRight(), '0044')
    expect(sheet.fields).toEqual([
      { label: 'Equipo', value: 'PC de escritorio' },
      { label: 'Motivo', value: 'Enciende sin imagen y con pitidos' },
      { label: 'Diagnóstico', value: 'Memoria RAM mal asentada (en 2 intentos)' },
    ])
    expect(sheet.notes).toEqual([{ text: es.service.penalties['wrong-diagnosis'], points: 10 }])
    expect(sheet.score).toBe('90 / 100')
    expect(sheet.delivered).toBe(false)
  })

  it('el preventivo no lleva diagnóstico y anota temperaturas', () => {
    let sim = createScenario('desktop', 'preventive')
    sim = simulate(sim, { verb: 'record-baseline', target: 'machine', tool: 'software', at: 1 }).state
    const sheet = orderSheet(en, buildReport(sim), '0042')
    expect(sheet.fields.map((f) => f.label)).toEqual(['Machine', 'Complaint'])
    expect(sheet.temps[0]).toMatch(/^Processor: before 91 °C, after 91 °C$/)
  })

  it('un diagnóstico sin causa se muestra con raya', () => {
    const sheet = orderSheet(es, buildReport(createScenario('desktop', 'e1')), '0043')
    expect(sheet.fields.at(-1)?.value).toBe('— (en 0 intentos)')
  })

  it('en texto plano lleva todo, listo para compartir', () => {
    const text = orderText(es, orderSheet(es, wrongThenRight(), '0044'))
    expect(text).toContain('PC Doctor · Orden de servicio 0044')
    expect(text).toContain('Sin trabajo registrado.')
    expect(text).toContain('(−10)')
    expect(text).toContain('Servicio fallido')
  })
})

describe('trabajo realizado', () => {
  it('agrupa las piezas por acción', () => {
    let sim = createScenario('desktop', 'preventive')
    const steps = [
      { verb: 'shutdown', target: 'machine', tool: null },
      { verb: 'blow', target: 'front-filter', tool: 'compressed-air' },
      { verb: 'blow', target: 'top-filter', tool: 'compressed-air' },
    ] as const
    steps.forEach((s, i) => {
      sim = simulate(sim, { ...s, at: i + 1 }).state
    })
    expect(orderSheet(es, buildReport(sim), '0042').work).toEqual(['Soplar: Filtro frontal, Filtro superior'])
  })
})

describe('recorrido guiado', () => {
  it('avanza por las cinco marcas, retrocede y termina solo', () => {
    const tour = useOnboarding.getState()
    tour.openWelcome()
    tour.startTour()
    expect(useOnboarding.getState()).toMatchObject({ welcomeOpen: false, tour: 0 })
    useOnboarding.getState().back()
    expect(useOnboarding.getState().tour).toBe(0)
    useOnboarding.getState().next()
    useOnboarding.getState().back()
    expect(useOnboarding.getState().tour).toBe(0)
    for (let i = 0; i < TOUR.length; i++) useOnboarding.getState().next()
    expect(useOnboarding.getState().tour).toBeNull()
    useOnboarding.getState().next()
    useOnboarding.getState().back()
    expect(useOnboarding.getState().tour).toBeNull()
  })

  it('se puede saltar y la bienvenida se cierra', () => {
    useOnboarding.getState().startTour()
    useOnboarding.getState().endTour()
    expect(useOnboarding.getState().tour).toBeNull()
    useOnboarding.getState().openWelcome()
    useOnboarding.getState().closeWelcome()
    expect(useOnboarding.getState().welcomeOpen).toBe(false)
  })
})
