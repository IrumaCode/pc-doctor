import { CameraControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { useServiceStore } from '../../state/serviceStore'
import { useReducedMotion } from '../../state/useReducedMotion'
import { useViewStore } from '../../state/viewStore'
import { PARTS, focusDistance, partPosition, viewDirection } from '../catalog'
import { restingLift } from '../serviceView'
import { bindCamera, setCameraAspect } from './cameraBridge'
import { CAMERA_LIMITS, CASE_Y, overview } from './views'

/**
 * Órbita y zoom, más los movimientos automáticos: vista general de cada modo y
 * acercamiento a la pieza seleccionada. Con movimiento reducido, cortes directos.
 */
export function CameraRig() {
  const ref = useRef<CameraControls>(null)
  const first = useRef(true)
  const mode = useViewStore((s) => s.mode)
  const selectedId = useViewStore((s) => s.selectedId)
  // Una pieza retirada descansa fuera del gabinete: la cámara va a donde está.
  const resting = useServiceStore((s) => (selectedId ? restingLift(s.sim, selectedId) : 0))
  const reduced = useReducedMotion()
  const aspect = useThree((s) => s.size.width / Math.max(s.size.height, 1))
  // El encuadre no debe recalcularse en cada cambio de tamaño de la ventana.
  const aspectRef = useRef(aspect)

  useEffect(() => {
    aspectRef.current = aspect
    setCameraAspect(aspect)
  }, [aspect])

  useEffect(() => {
    bindCamera(ref.current)
    return () => bindCamera(null)
  }, [])

  useEffect(() => {
    const controls = ref.current
    if (!controls) return
    const animate = !reduced && !first.current
    first.current = false

    if (selectedId && mode === 'exploded') {
      // En el diagrama la pieza está a la vista: se conserva el ángulo de la persona.
      const spec = PARTS[selectedId]
      const [x, y, z] = partPosition(spec, Math.max(spec.travel, resting))
      void controls.moveTo(x, y + CASE_Y, z, animate)
      void controls.dollyTo(focusDistance(spec), animate)
    } else if (selectedId) {
      const spec = PARTS[selectedId]
      const [x, y, z] = partPosition(spec, resting)
      const [dx, dy, dz] = viewDirection(selectedId)
      const d = focusDistance(spec) / Math.hypot(dx, dy, dz)
      void controls.setLookAt(
        x + dx * d,
        y + CASE_Y + dy * d,
        z + dz * d,
        x,
        y + CASE_Y,
        z,
        animate,
      )
    } else {
      const { position, target } = overview(mode, aspectRef.current)
      void controls.setLookAt(...position, ...target, animate)
    }
  }, [mode, selectedId, reduced, resting])

  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={CAMERA_LIMITS.minDistance}
      maxDistance={CAMERA_LIMITS.maxDistance}
      minPolarAngle={CAMERA_LIMITS.minPolarAngle}
      maxPolarAngle={CAMERA_LIMITS.maxPolarAngle}
      smoothTime={0.22}
      draggingSmoothTime={0.09}
    />
  )
}
