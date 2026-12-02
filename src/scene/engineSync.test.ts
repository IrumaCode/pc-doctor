import { describe, expect, it } from 'vitest'
import { createScenario } from '../engine'
import { PARTS, PART_IDS } from './catalog'

// La escena y el motor nombran las mismas piezas. El motor no importa la
// escena; es la escena la que vigila que sigan de acuerdo.

const machine = createScenario('desktop', 'preventive').machine
const engineIds = [...Object.keys(machine.components), ...Object.keys(machine.panels)]

/** En la escena el chasis es un modelo; en el motor es solo el punto de tierra. */
const SCENE_ONLY = ['chassis']

describe('escena y motor', () => {
  it('toda pieza del motor tiene modelo en la escena', () => {
    for (const id of engineIds) expect(PART_IDS).toContain(id)
  })

  it('toda pieza de la escena existe en el motor', () => {
    for (const id of PART_IDS) {
      if (!SCENE_ONLY.includes(id)) expect(engineIds).toContain(id)
    }
  })

  it('las dos partes coinciden en qué tapa a qué', () => {
    for (const [id, component] of Object.entries(machine.components)) {
      const scene = PARTS[id as keyof typeof PARTS]
      expect([...scene.blockedBy].sort(), id).toEqual([...component.blockedBy].sort())
    }
  })
})
