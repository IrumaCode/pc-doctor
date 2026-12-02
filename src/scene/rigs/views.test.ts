import { describe, expect, it } from 'vitest'
import { CAMERA_LIMITS, overview } from './views'

const distance = (pose: ReturnType<typeof overview>) =>
  Math.hypot(
    pose.position[0] - pose.target[0],
    pose.position[1] - pose.target[1],
    pose.position[2] - pose.target[2],
  )

describe('vistas generales de cámara', () => {
  it('mira el equipo desde el lado abierto y por encima del banco', () => {
    const pose = overview('assembled', 1.6)
    expect(pose.position[0]).toBeGreaterThan(pose.target[0])
    expect(pose.position[1]).toBeGreaterThan(pose.target[1])
  })

  it('se aleja más en la vista explosionada', () => {
    expect(distance(overview('exploded', 1.6))).toBeGreaterThan(
      distance(overview('assembled', 1.6)),
    )
  })

  it('se aleja en lienzos estrechos sin pasar del límite', () => {
    const wide = distance(overview('assembled', 1.6))
    const narrow = distance(overview('assembled', 0.6))
    expect(narrow).toBeGreaterThan(wide)
    expect(distance(overview('exploded', 0.1))).toBeLessThanOrEqual(
      CAMERA_LIMITS.maxDistance + 1e-9,
    )
  })
})
