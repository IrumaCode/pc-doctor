import type { CameraControls } from '@react-three/drei'
import { prefersReducedMotion } from '../../state/useReducedMotion'
import { useViewStore } from '../../state/viewStore'
import { overview } from './views'

// Puente entre los controles de la interfaz (botones, teclado) y la cámara de
// la escena, que vive dentro del lienzo.

let controls: CameraControls | null = null
let aspect = 1.5

export function bindCamera(next: CameraControls | null): void {
  controls = next
}

export function setCameraAspect(next: number): void {
  aspect = next
}

const animate = () => !prefersReducedMotion()

export const cameraActions = {
  /** Gira la cámara alrededor del objetivo, en radianes. */
  orbit(azimuth: number, polar: number): void {
    void controls?.rotate(azimuth, polar, animate())
  },
  /** Acerca (positivo) o aleja (negativo), en metros. */
  dolly(distance: number): void {
    void controls?.dolly(distance, animate())
  },
  /** Vuelve a la vista general del modo actual. */
  reset(): void {
    const { position, target } = overview(useViewStore.getState().mode, aspect)
    void controls?.setLookAt(...position, ...target, animate())
  },
}
