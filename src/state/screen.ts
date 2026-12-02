import { runPost, type BeepCode, type EngineEvent, type SimulationState } from '../engine'

// Lo que vería el cliente en su monitor. Sale del estado del motor y de las
// últimas lecturas: el motor no modela la imagen, solo sus causas.

export type Screen =
  | { kind: 'off' }
  | { kind: 'no-signal' }
  | { kind: 'no-image'; beep: BeepCode }
  | { kind: 'fan-warning' }
  | { kind: 'artifacts' }
  | { kind: 'desktop' }

function fromPost(sim: SimulationState): Screen {
  const post = runPost(sim.machine)
  if (post.result === 'no-power') return { kind: 'no-signal' }
  if (post.beep !== '1-short') return { kind: 'no-image', beep: post.beep }
  if (post.warnings.includes('cpu-fan-error')) return { kind: 'fan-warning' }
  return { kind: 'desktop' }
}

/** Pantalla al abrir la orden: si el equipo llega encendido, ya arrancó. */
export function initialScreen(sim: SimulationState): Screen {
  return sim.machine.power.running ? fromPost(sim) : { kind: 'off' }
}

/** Pantalla después de una acción, a partir de sus eventos. */
export function nextScreen(previous: Screen, events: readonly EngineEvent[], sim: SimulationState): Screen {
  let screen = previous
  for (const event of events) {
    if (event.type !== 'reading') continue
    const { reading } = event
    if (reading.kind === 'post') {
      if (reading.result === 'no-power') screen = { kind: 'no-signal' }
      else if (reading.beep !== null && reading.beep !== '1-short') screen = { kind: 'no-image', beep: reading.beep }
      else if (reading.warnings.length > 0) screen = { kind: 'fan-warning' }
      else screen = { kind: 'desktop' }
    }
    if (reading.kind === 'temps') {
      if (reading.artifacts) screen = { kind: 'artifacts' }
      else if (screen.kind === 'artifacts') screen = { kind: 'desktop' }
    }
  }
  // Apagado por cualquier vía: el monitor se queda sin imagen.
  if (!sim.machine.power.running && screen.kind !== 'no-signal') return { kind: 'off' }
  return screen
}
