import { describe, expect, it } from 'vitest'
import { createScenario, listScenarios } from '../engine'
import { en } from './en'
import { es } from './es'

// El compilador ya exige un texto por cada código del motor. Estas pruebas
// cubren lo que llega como texto libre: síntomas y pasos de cada escenario.

describe.each([
  ['es', es],
  ['en', en],
])('textos en %s', (_, messages) => {
  for (const id of listScenarios('desktop')) {
    const { scenario } = createScenario('desktop', id)

    it(`nombra el síntoma de ${id}`, () => {
      expect(messages.service.symptoms[scenario.symptom]).toBeTruthy()
    })

    it(`nombra y explica cada paso de ${id}`, () => {
      for (const step of scenario.steps) {
        expect(messages.service.steps.list[step.id]?.title, step.id).toBeTruthy()
        expect(messages.service.steps.list[step.id]?.hint, step.id).toBeTruthy()
      }
    })
  }
})
