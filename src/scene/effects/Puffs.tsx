import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BufferAttribute, BufferGeometry, type Points, PointsMaterial } from 'three'
import { useServiceStore } from '../../state/serviceStore'
import { useReducedMotion } from '../../state/useReducedMotion'
import { PARTS, type PartId } from '../catalog'

// Nube breve de polvo al soplar o cepillar. Es la confirmación visual de la
// limpieza; con movimiento reducido no aparece y el cambio de material basta.

const LIFETIME = 0.7
const PARTICLES = 60

interface Puff {
  id: number
  part: PartId
}

const isPart = (id: string): id is PartId => id in PARTS

function PuffCloud({ part, onDone }: { part: PartId; onDone: () => void }) {
  const ref = useRef<Points>(null)
  const age = useRef(0)
  const invalidate = useThree((s) => s.invalidate)

  const { geometry, directions, material } = useMemo(() => {
    const geometry = new BufferGeometry()
    const positions = new Float32Array(PARTICLES * 3)
    const directions = Array.from({ length: PARTICLES }, (_, i) => {
      // Reparto determinista en esfera: el ángulo dorado basta para una nube.
      const y = 1 - (i / (PARTICLES - 1)) * 2
      const r = Math.sqrt(1 - y * y)
      const theta = i * 2.39996
      return [Math.cos(theta) * r, y * 0.6 + 0.3, Math.sin(theta) * r] as const
    })
    geometry.setAttribute('position', new BufferAttribute(positions, 3))
    const material = new PointsMaterial({
      color: '#CFC9BC',
      size: 0.008,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    })
    return { geometry, directions, material }
  }, [])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  // Se anima a través de la malla montada: los objetos de three son mutables.
  useFrame((_, delta) => {
    const points = ref.current
    if (!points) return
    age.current += Math.min(delta, 0.1)
    const t = age.current / LIFETIME
    if (t >= 1) {
      onDone()
      return
    }
    const spread = 0.02 + 0.12 * (1 - (1 - t) ** 3)
    const attribute = points.geometry.getAttribute('position') as BufferAttribute
    directions.forEach(([x, y, z], i) => attribute.setXYZ(i, x * spread, y * spread, z * spread))
    attribute.needsUpdate = true
    ;(points.material as PointsMaterial).opacity = 0.8 * (1 - t)
    invalidate()
  })

  return <points ref={ref} geometry={geometry} material={material} position={PARTS[part].home} raycast={() => null} />
}

export function Puffs() {
  const reduced = useReducedMotion()
  const [puffs, setPuffs] = useState<Puff[]>([])
  const seen = useRef(0)

  useEffect(
    () =>
      useServiceStore.subscribe((state) => {
        const fresh = state.feed.filter((entry) => entry.id > seen.current)
        if (fresh.length === 0) return
        seen.current = fresh[fresh.length - 1]?.id ?? seen.current
        if (reduced) return
        const added = fresh.flatMap(({ id, event }) =>
          event.type === 'dust-cleared' && isPart(event.target) ? [{ id, part: event.target }] : [],
        )
        if (added.length > 0) setPuffs((current) => [...current, ...added])
      }),
    [reduced],
  )

  return (
    <>
      {puffs.map((puff) => (
        <PuffCloud
          key={puff.id}
          part={puff.part}
          onDone={() => setPuffs((current) => current.filter((p) => p.id !== puff.id))}
        />
      ))}
    </>
  )
}
