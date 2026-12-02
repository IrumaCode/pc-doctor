import { describe, expect, it } from 'vitest'
import {
  PARTS,
  PART_IDS,
  focusDistance,
  partPosition,
  removalOrder,
  viewDirection,
  type PartId,
} from './catalog'

describe('catálogo de piezas', () => {
  it('no repite identificadores', () => {
    expect(new Set(PART_IDS).size).toBe(PART_IDS.length)
  })

  it('define cada pieza con su propio id', () => {
    for (const id of PART_IDS) {
      expect(PARTS[id].id).toBe(id)
    }
  })

  it('usa ejes de extracción unitarios', () => {
    for (const id of PART_IDS) {
      const [x, y, z] = PARTS[id].axis
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6)
    }
  })

  it('solo el chasis se queda en su sitio', () => {
    for (const id of PART_IDS) {
      const { travel } = PARTS[id]
      if (id === 'chassis') expect(travel).toBe(0)
      else expect(travel).toBeGreaterThan(0)
    }
  })

  it('mantiene las piezas dentro del gabinete cuando está armado', () => {
    for (const id of PART_IDS) {
      const [x, y, z] = PARTS[id].home
      expect(Math.abs(x)).toBeLessThanOrEqual(0.11)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(0.46)
      expect(Math.abs(z)).toBeLessThanOrEqual(0.23)
    }
  })

  it('solo bloquea con piezas existentes, nunca consigo misma', () => {
    for (const id of PART_IDS) {
      for (const blocker of PARTS[id].blockedBy) {
        expect(PART_IDS).toContain(blocker)
        expect(blocker).not.toBe(id)
      }
    }
  })

  it('retira primero lo que bloquea', () => {
    for (const id of PART_IDS) {
      for (const blocker of PARTS[id].blockedBy) {
        expect(removalOrder(blocker)).toBeLessThan(removalOrder(id))
      }
    }
  })

  it('no tiene bloqueos circulares', () => {
    const visit = (id: PartId, trail: PartId[]): void => {
      expect(trail).not.toContain(id)
      for (const blocker of PARTS[id].blockedBy) visit(blocker, [...trail, id])
    }
    for (const id of PART_IDS) visit(id, [])
  })
})

describe('geometría de vista', () => {
  it('desplaza la pieza por su eje', () => {
    const [x, y, z] = partPosition(PARTS['top-filter'], 0.1)
    expect(x).toBe(0)
    expect(y).toBeCloseTo(0.5525, 6)
    expect(z).toBe(0)
    expect(partPosition(PARTS.gpu, 0)).toEqual(PARTS.gpu.home)
  })

  it('mira todas las piezas desde el lado abierto y por encima del banco', () => {
    for (const id of PART_IDS) {
      const [x, y] = viewDirection(id)
      expect(x).toBeGreaterThan(0)
      expect(y).toBeGreaterThan(0)
    }
  })

  it('aleja más la cámara para piezas grandes, con un mínimo', () => {
    expect(focusDistance(PARTS.chassis)).toBeGreaterThan(focusDistance(PARTS.gpu))
    expect(focusDistance(PARTS.cpu)).toBe(0.34)
  })
})
