import { Html, Line } from '@react-three/drei'
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { type ReactNode, useEffect, useRef } from 'react'
import { type Group, type Material, Mesh, MeshStandardMaterial } from 'three'
import { useMessages } from '../../i18n'
import { useReducedMotion } from '../../state/useReducedMotion'
import { highlightLevel, isBlocking, liftDistance, useViewStore } from '../../state/viewStore'
import { PARTS, PART_IDS, type PartId, removalOrder } from '../catalog'
import { ghost } from '../materials'
import { HighlightContext } from './highlight'
import styles from './labels.module.css'

/** Duración del recorrido de una pieza y desfase entre piezas, en segundos. */
const DURATION = 0.42
const STAGGER = 0.045

/** Arranque y frenado suaves, sin rebote: movimiento con peso. */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

interface PartRigProps {
  id: PartId
  children: ReactNode
}

/**
 * Envuelve el modelo de una pieza: la desplaza por su eje real de extracción,
 * dibuja su línea guía y su nombre, y traduce el puntero a señalar y seleccionar.
 */
export function PartRig({ id, children }: PartRigProps) {
  const spec = PARTS[id]
  const body = useRef<Group>(null)
  const guide = useRef<Group>(null)
  const tween = useRef({ from: 0, to: 0, value: 0, t: 1, wait: 0 })
  const lastMode = useRef(useViewStore.getState().mode)

  const target = useViewStore((s) => liftDistance(s, id))
  const level = useViewStore((s) => highlightLevel(s, id))
  const blocking = useViewStore((s) => isBlocking(s, id))
  const mode = useViewStore((s) => s.mode)
  const hover = useViewStore((s) => s.hover)
  const select = useViewStore((s) => s.select)
  const reduced = useReducedMotion()
  const invalidate = useThree((s) => s.invalidate)
  const name = useMessages().parts[id].name

  useEffect(() => {
    const tw = tween.current
    const modeChanged = lastMode.current !== mode
    lastMode.current = mode
    if (tw.to === target) return
    tw.from = tw.value
    tw.to = target
    tw.t = 0
    // Al explosionar sale primero lo de fuera; al armar, entra primero lo de dentro.
    const order = removalOrder(id)
    const rank = target > tw.from ? order : PART_IDS.length - 1 - order
    tw.wait = modeChanged ? rank * STAGGER : 0
    invalidate()
  }, [target, mode, id, invalidate])

  // Lo que tapa a la pieza seleccionada se vuelve silueta para dejarla ver.
  useEffect(() => {
    const group = body.current
    if (!group || !blocking) return
    const originals = new Map<Mesh, Material | Material[]>()
    group.traverse((object) => {
      if (object instanceof Mesh && object.material instanceof MeshStandardMaterial) {
        originals.set(object, object.material)
        object.material = ghost
      }
    })
    invalidate()
    return () => {
      for (const [mesh, material] of originals) mesh.material = material
      invalidate()
    }
  }, [blocking, invalidate])

  useFrame((_, delta) => {
    const tw = tween.current
    if (tw.t >= 1) return
    // Con render bajo demanda, el primer cuadro tras una pausa trae un delta
    // enorme. El tope es holgado para que en equipos lentos la animación no se
    // alargue: a 10 cuadros por segundo sigue durando lo mismo.
    const dt = Math.min(delta, 0.1)
    if (reduced) tw.t = 1
    else if (tw.wait > 0) tw.wait -= dt
    else tw.t = Math.min(1, tw.t + dt / DURATION)
    tw.value = tw.from + (tw.to - tw.from) * ease(tw.t)
    body.current?.position.set(
      spec.axis[0] * tw.value,
      spec.axis[1] * tw.value,
      spec.axis[2] * tw.value,
    )
    if (guide.current) {
      guide.current.scale.setScalar(Math.max(tw.value, 1e-4))
      guide.current.visible = tw.value > 0.004
    }
    invalidate()
  })

  // Una silueta no intercepta el puntero: deja pasar el evento a lo que hay detrás.
  const onOver = (event: ThreeEvent<PointerEvent>) => {
    if (blocking) return
    event.stopPropagation()
    hover(id)
    document.body.style.cursor = 'pointer'
  }
  const onOut = () => {
    if (useViewStore.getState().hoveredId === id) hover(null)
    document.body.style.cursor = ''
  }
  const onClick = (event: ThreeEvent<MouseEvent>) => {
    // Un arrastre para girar la cámara no cuenta como selección.
    if (blocking || event.delta > 4) return
    event.stopPropagation()
    select(id)
  }

  const labelled = level > 0 || (mode === 'exploded' && id !== 'chassis')

  return (
    <>
      {spec.travel > 0 && (
        <group ref={guide} position={spec.home} visible={false}>
          <Line
            points={[[0, 0, 0], spec.axis]}
            color="#E6EBEF"
            lineWidth={1}
            dashed
            dashSize={0.02}
            gapSize={0.014}
            transparent
            opacity={0.6}
            raycast={() => null}
          />
        </group>
      )}
      <group ref={body} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        <HighlightContext.Provider value={level}>{children}</HighlightContext.Provider>
        {labelled && (
          <Html
            position={[
              spec.home[0] + spec.label[0],
              spec.home[1] + spec.label[1],
              spec.home[2] + spec.label[2],
            ]}
            center
            zIndexRange={[level === 2 ? 6 : 4, 0]}
            className={styles.anchor}
          >
            <span className={styles.label} data-level={level} aria-hidden="true">
              {name}
            </span>
          </Html>
        )}
      </group>
    </>
  )
}
