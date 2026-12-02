import { describe, expect, it } from 'vitest'
import { createScenario, simulate, type EngineEvent } from '../engine'
import { initialScreen, nextScreen } from './screen'

const reading = (r: Extract<EngineEvent, { type: 'reading' }>['reading']): EngineEvent => ({ type: 'reading', reading: r })

describe('monitor del cliente', () => {
  it('al abrir la orden muestra lo que dejaría el arranque', () => {
    expect(initialScreen(createScenario('desktop', 'preventive'))).toEqual({ kind: 'desktop' })
    expect(initialScreen(createScenario('desktop', 'e6'))).toEqual({ kind: 'fan-warning' })
    expect(initialScreen(createScenario('desktop', 'e1'))).toEqual({ kind: 'off' })
  })

  it('el código de pitidos deja la pantalla sin imagen', () => {
    const sim = createScenario('desktop', 'e2')
    sim.machine.power.running = true
    const screen = nextScreen({ kind: 'off' }, [reading({ kind: 'post', result: 'started', beep: '3-long', warnings: [] })], sim)
    expect(screen).toEqual({ kind: 'no-image', beep: '3-long' })
  })

  it('el arranque con 5 cortos en el BIOS también es sin imagen', () => {
    const sim = createScenario('desktop', 'preventive')
    const screen = nextScreen({ kind: 'desktop' }, [reading({ kind: 'post', result: 'started', beep: '5-short', warnings: [] })], sim)
    expect(screen).toEqual({ kind: 'no-image', beep: '5-short' })
  })

  it('sin energía al encender queda sin señal, aunque el equipo siga apagado', () => {
    const sim = createScenario('desktop', 'e1')
    const screen = nextScreen({ kind: 'off' }, [reading({ kind: 'post', result: 'no-power', beep: null, warnings: [] })], sim)
    expect(screen).toEqual({ kind: 'no-signal' })
  })

  it('los artefactos aparecen bajo carga y se van con una prueba limpia', () => {
    const sim = createScenario('desktop', 'e5')
    const artifacts = nextScreen({ kind: 'desktop' }, [reading({ kind: 'temps', sensors: [], artifacts: true, shutdown: false })], sim)
    expect(artifacts).toEqual({ kind: 'artifacts' })
    const clean = nextScreen(artifacts, [reading({ kind: 'temps', sensors: [], artifacts: false, shutdown: false })], sim)
    expect(clean).toEqual({ kind: 'desktop' })
    expect(nextScreen({ kind: 'fan-warning' }, [reading({ kind: 'temps', sensors: [], artifacts: false, shutdown: false })], sim)).toEqual({
      kind: 'fan-warning',
    })
  })

  it('se apaga con el equipo, sea cual sea la acción', () => {
    const { state, events } = simulate(createScenario('desktop', 'preventive'), {
      verb: 'shutdown',
      target: 'machine',
      tool: null,
      at: 1,
    })
    expect(nextScreen({ kind: 'desktop' }, events, state)).toEqual({ kind: 'off' })
  })

  it('las lecturas que no son de pantalla no la cambian', () => {
    const sim = createScenario('desktop', 'preventive')
    const screen = nextScreen({ kind: 'desktop' }, [{ type: 'acted', verb: 'inspect', target: 'gpu' }, reading({ kind: 'inspection', target: 'gpu', findings: ['dusty'] })], sim)
    expect(screen).toEqual({ kind: 'desktop' })
  })
})
