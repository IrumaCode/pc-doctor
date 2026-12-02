import { useContext, useLayoutEffect, useRef } from 'react'
import { BoxGeometry, type InstancedMesh, MeshStandardMaterial, Object3D } from 'three'
import type { Vec3 } from '../catalog'
import { SurfaceContext } from '../rigs/highlight'

// Pelusa de polvo: hebras pequeñas instanciadas sobre aletas, aspas y filtros.
// Se ve antes de leerse, y desaparece al limpiar.

const geometry = new BoxGeometry(1, 1, 1)
const material = new MeshStandardMaterial({ color: '#CFC9BC', roughness: 1, metalness: 0 })

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface LintProps {
  /** Caja donde se reparten las hebras. */
  size: Vec3
  position?: Vec3
  rotation?: Vec3
  /** Hebras con la pieza tapada del todo. */
  max: number
  seed: number
}

export function Lint({ size, position, rotation, max, seed }: LintProps) {
  const ref = useRef<InstancedMesh>(null)
  const { dust, temp, ghost } = useContext(SurfaceContext)
  const count = ghost || temp !== null ? 0 : Math.round(max * Math.max(0, (dust - 0.1) / 0.9))

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const random = mulberry32(seed)
    const dummy = new Object3D()
    for (let i = 0; i < max; i++) {
      dummy.position.set(
        (random() - 0.5) * size[0],
        (random() - 0.5) * size[1],
        (random() - 0.5) * size[2],
      )
      dummy.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI)
      const length = 0.003 + random() * 0.005
      dummy.scale.set(length, 0.0009 + random() * 0.0012, 0.0005)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [max, seed, size])

  useLayoutEffect(() => {
    if (ref.current) ref.current.count = count
  }, [count])

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, max]}
      position={position}
      rotation={rotation}
      raycast={() => null}
    />
  )
}
