import type { Vec3 } from '../catalog'
import type { ViewMode } from '../../state/viewStore'

/** Altura del piso del gabinete sobre el tapete: lo que levantan las patas. */
export const CASE_Y = 0.012

export const CAMERA_LIMITS = {
  minDistance: 0.3,
  maxDistance: 4,
  minPolarAngle: 0.2,
  /** Un poco por encima del horizonte: la cámara nunca baja del banco. */
  maxPolarAngle: 1.5,
  fov: 35,
} as const

interface Framing {
  target: Vec3
  /** Dirección desde el objetivo hacia la cámara. */
  direction: Vec3
  distance: number
}

const FRAMINGS: Record<ViewMode, Framing> = {
  // Desde el lado abierto, algo hacia el frente: se ve el interior.
  assembled: { target: [0, 0.235, 0], direction: [1, 0.42, -0.62], distance: 1.3 },
  // De frente al eje de extracción, para que las piezas no se tapen entre sí.
  exploded: { target: [0.6, 0.2, 0], direction: [0.12, 0.5, -1], distance: 2.3 },
  thermal: { target: [0, 0.235, 0], direction: [1, 0.42, -0.62], distance: 1.3 },
}

/** Relación de aspecto para la que están pensadas las distancias de arriba. */
const DESIGN_ASPECT = 1.35

export interface CameraPose {
  position: Vec3
  target: Vec3
}

/**
 * Vista general de cada modo. En lienzos estrechos la cámara se aleja para que
 * el equipo quepa a lo ancho.
 */
export function overview(mode: ViewMode, aspect: number): CameraPose {
  const { target, direction, distance } = FRAMINGS[mode]
  const fit = aspect < DESIGN_ASPECT ? DESIGN_ASPECT / Math.max(aspect, 0.4) : 1
  const d = Math.min(distance * fit, CAMERA_LIMITS.maxDistance)
  const length = Math.hypot(direction[0], direction[1], direction[2])
  return {
    target,
    position: [
      target[0] + (direction[0] / length) * d,
      target[1] + (direction[1] / length) * d,
      target[2] + (direction[2] / length) * d,
    ],
  }
}
